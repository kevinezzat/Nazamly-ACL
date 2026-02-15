/**
 * Admin service layer
 * Handles all database operations related to admin operations
 */

import SignupRequest from '../models/SignupRequest.js';
import { SIGNUP_REQUEST_STATUS, USER_STATUS } from '../constants/statuses.js';
import BoothApplication from '../models/BoothApplication.js';
import Event from '../models/Event.js';
import Poll from '../models/Poll.js';
import User from '../models/User.js';
import { notifyVendorApplicationStatusChange, sendVisitorQRCodesToVendor } from './notificationService.js';
import { generateVisitorQRCodes, generateBoothAttendeesQRCodes } from './qrCodeService.js';

/**
 * Get signup requests with pagination and filters
 * @param {Object} options - Query options
 * @param {number} options.page - Page number
 * @param {number} options.limit - Number of items per page
 * @param {string} [options.status] - Filter by status
 * @param {string} [options.search] - Search by email
 * @returns {Promise<Object>} Object containing requests and pagination metadata
 */
export const getSignupRequests = async ({ page, limit, status, search }) => {
  // Build query
  const query = {};

  // Filter by status if provided
  if (status) {
    query.status = status;
  }

  // Search across multiple fields if provided
  if (search) {
    query.$or = [
      { email: { $regex: search, $options: 'i' } },
      { firstName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } }
    ];
  }

  // Calculate skip for pagination
  const skip = (page - 1) * limit;

  // Execute query with pagination
  const [requests, totalCount] = await Promise.all([
    SignupRequest.find(query)
      .populate('reviewedBy', 'email role')
      .sort({ createdAt: -1 }) // Most recent first
      .skip(skip)
      .limit(limit)
      .select('-password'), // Exclude password from results
    SignupRequest.countDocuments(query)
  ]);

  // Calculate pagination metadata
  const totalPages = Math.ceil(totalCount / limit);
  const hasNextPage = page < totalPages;
  const hasPrevPage = page > 1;

  return {
    requests,
    pagination: {
      page,
      limit,
      totalCount,
      totalPages,
      hasNextPage,
      hasPrevPage
    }
  };
};

/**
 * Find a signup request by ID
 * @param {string} requestId - The ID of the signup request
 * @returns {Promise<Object|null>} Signup request or null
 */
export const findSignupRequestById = async (requestId) => {
  return await SignupRequest.findById(requestId);
};

/**
 * Find a signup request by query conditions
 * @param {Object} query - Query conditions
 * @returns {Promise<Object|null>} Signup request or null
 */
export const findSignupRequest = async (query) => {
  return await SignupRequest.findOne(query);
};

/**
 * Update a signup request
 * @param {Object} signupRequest - The signup request document to update
 * @param {Object} updates - Object containing fields to update
 * @returns {Promise<Object>} Updated signup request
 */
export const updateSignupRequest = async (signupRequest, updates) => {
  Object.assign(signupRequest, updates);
  await signupRequest.save();
  return signupRequest;
};

/**
 * Get vendor participation (booth) applications for admin listing
 * Supports optional filters: status ('pending'|'approved'|'rejected') and type ('bazaar'|'platform')
 * Includes 'isLocked' flag indicating if application is in an active poll
 * @param {Object} options - Query options
 * @param {number} options.page - Page number
 * @param {number} options.limit - Items per page
 * @param {string} [options.vendor] - Filter by vendor ID
 * @param {string} [options.status] - Filter by status
 * @param {string} [options.type] - 'bazaar' for event-based booths, 'platform' for platform booths
 * @returns {Promise<Object>} Object containing applications with isLocked flag and pagination info
 */
export const getVendorParticipationRequests = async ({ page = 1, limit = 10, vendor, status, type } = {}) => {
  const query = {};

  // If vendor id given, filter by vendor. Otherwise return all applications.
  if (vendor) {
    query.vendor = vendor;
  }

  // Filter by status if provided
  // Special case: status === 'new' means applications submitted in the last 30 days (any status)
  if (status) {
    if (status === 'new') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() + (-30));
      query.submittedAt = { $gte: thirtyDaysAgo };
    } else {
      query.status = status;
    }
  }

  // Filter by type if provided
  if (type) {
    if (type === 'bazaar') {
      query.event = { $ne: null };
    } else if (type === 'platform') {
      query.event = null;
    }
  }

  const skip = (page - 1) * limit;

  // --- Step 1: Get all the applications ---
  const [applications, totalCount] = await Promise.all([
    BoothApplication.find(query)
      .populate('vendor', 'firstName lastName CompanyName email taxCard')
      .populate('event', 'name startDate endDate location')
      .sort({ submittedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec(),
    BoothApplication.countDocuments(query)
  ]);

  // --- Step 2: Get all "locked" application IDs ---
  // Find all polls that are 'active'
  const activePolls = await Poll.find({ status: 'active' })
    .select('options')
    .lean()
    .exec();

  // Create a fast-lookup Set of all app IDs that are in those active polls
  const lockedAppIds = new Set();
  activePolls.forEach(poll => {
    if (poll.options && Array.isArray(poll.options)) {
      poll.options.forEach(optionId => {
        lockedAppIds.add(optionId.toString());
      });
    }
  });

  // --- Step 3: Map the results in your code ---
  // Add isLocked flag and hasDocuments flag to each application
  const applicationsWithLockStatus = applications.map(app => {
    // Check if vendor has any documents uploaded
    const hasDocuments = !!(app.vendor?.taxCard?.url);
    
    return {
      ...app,
      isLocked: lockedAppIds.has(app._id.toString()),
      hasDocuments
    };
  });

  return {
    applications: applicationsWithLockStatus,
    pagination: {
      total: totalCount,
      page,
      limit,
      pages: Math.ceil(totalCount / limit)
    }
  };
};

/**
 * Change status for a booth application
 * Prevents status changes if application is locked (in an active poll)
 * @param {string} applicationId - BoothApplication id
 * @param {string} status - 'approved' or 'rejected'
 * @param {string} reviewerId - Admin user id performing the action
 * @param {number} participationFee - Participation fee (optional, for approved applications)
 * @returns {Promise<Object>} Updated application
 */
export const changeBoothApplicationStatus = async (applicationId, status, reviewerId, participationFee = 0) => {
  const allowed = ['approved', 'rejected'];
  if (!allowed.includes(status)) {
    const err = new Error('Invalid status');
    err.statusCode = 400;
    throw err;
  }

  const application = await BoothApplication.findById(applicationId);
  if (!application) {
    const err = new Error('Booth application not found');
    err.statusCode = 404;
    throw err;
  }

  // Check if application is locked (in an active poll)
  const activePollWithApp = await Poll.findOne({
    status: 'active',
    options: applicationId
  }).select('_id title');

  if (activePollWithApp) {
    const err = new Error(`Cannot change status: Application is currently in an active poll (${activePollWithApp.title})`);
    err.statusCode = 403;
    throw err;
  }

  // Prevent re-processing if already final
  if (application.status === 'approved' || application.status === 'rejected') {
    const err = new Error('Application has already been processed');
    err.statusCode = 400;
    throw err;
  }

  application.status = status;
  application.reviewedBy = reviewerId;
  application.reviewedAt = new Date();

  // Set payment deadline to 3 days from now when approving
  if (status === 'approved') {
    const deadlineDate = new Date();
    deadlineDate.setDate(deadlineDate.getDate() + 3);
    application.paymentDeadline = deadlineDate;
    
    // Allow admin to override calculated fee if provided
    if (participationFee > 0) {
      application.participationFee = participationFee;
      console.log(`Admin override: participation fee set to ${participationFee}`);
    }
  }

  // If approving a platform application (no event attached), create an Event of type 'Booth'
  if (status === 'approved' && !application.event) {
    // Ensure vendor is populated to access CompanyName
  await application.populate('vendor', 'CompanyName email');

    // Create event with minimal required info; these can be edited later by Events Office
    const vendorDoc = application.vendor;
    const vendorDisplayName = vendorDoc?.CompanyName || vendorDoc?.email || 'Vendor';
    const name = `Booth for ${vendorDisplayName} `;
    
    // Calculate start date: 1 week after submission
    const startDate = new Date(application.submittedAt);
    startDate.setDate(startDate.getDate() + 7);
    
    // Calculate end date based on duration
    const durationWeeksRaw = Number(application.setupDuration);
    const durationWeeks = Number.isFinite(durationWeeksRaw) && durationWeeksRaw > 0 ? durationWeeksRaw : 1;
    const endDate = new Date(startDate.getTime() + durationWeeks * 7 * 24 * 60 * 60 * 1000);

    const boothEvent = new Event({
      name,
      type: 'Booth',
      location: application.boothCode || application.setupLocation || 'TBD',
      startDate: startDate,
      endDate: endDate,
      status: 'Published'
    });
    await boothEvent.save();
    application.event = boothEvent._id;
  }

  await application.save();

  // Ensure vendor is populated for email notification (needed for both approved and rejected)
  if (!application.vendor || !application.vendor.email) {
    await application.populate('vendor', 'CompanyName email');
  }

  // Notify vendor via email about status change
  try {
    await notifyVendorApplicationStatusChange(application, status);
    
    // If approved and event exists, check payment before sending QR codes
    if (status === 'approved' && application.event) {
      // Ensure event is populated with full details
      if (!application.event.name) {
        await application.populate('event');
      }
      
      console.log(`Application approved for event: ${application.event.name}`);
      
      // Check if payment exists via Transaction model
      const Transaction = (await import('../models/Transaction.js')).default;
      const existingPayment = await Transaction.findOne({
        user: application.vendor._id || application.vendor,
        'metadata.application': application._id,
        type: 'PAYMENT',
        description: { $regex: /Participation fee/ }
      });
      
      // Only send QR codes if payment is completed OR no fee is set
      if (existingPayment || !application.participationFee || application.participationFee <= 0) {
        console.log(`Generating QR codes (payment exists: ${!!existingPayment}, fee: ${application.participationFee})`);
        
        const isBazaarOrBooth = ['Bazaar', 'Booth'].includes(application.event.type);
        
        if (isBazaarOrBooth && application.event.status === 'Published') {
          try {
            const qrCodesData = await generateBoothAttendeesQRCodes(application._id);
            
            if (qrCodesData && qrCodesData.length > 0) {
              await sendVisitorQRCodesToVendor(application, qrCodesData);
              console.log(`✅ Sent ${qrCodesData.length} QR codes to vendor`);
            }
          } catch (qrError) {
            console.error('Failed to generate/send QR codes:', qrError);
          }
        }
      } else {
        console.log(`⏳ Payment required - QR codes will be sent after payment`);
      }
    }
  } catch (notificationError) {
    console.error('Failed to send vendor notification email:', notificationError);
    // Don't throw - application status was already changed successfully
  }

  return await BoothApplication.findById(applicationId)
    .populate('vendor', 'firstName lastName CompanyName email')
    .populate('reviewedBy', 'email role')
    .populate('event', 'name startDate endDate location type status');
};

/**
 * Block a user (Requirement 19)
 * Admin can block any user to prevent them from accessing the system
 * @param {string} userId - User ID to block
 * @returns {Promise<Object>} Updated user
 */
export const blockUser = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error('User not found');
  }

  // Check if user is already blocked
  if (user.status === USER_STATUS.BLOCKED) {
    throw new Error('User is already blocked');
  }

  // Block the user
  user.status = USER_STATUS.BLOCKED;
  await user.save();

  return user;
};

/**
 * Unblock a user (Requirement 19)
 * Admin can unblock a previously blocked user
 * @param {string} userId - User ID to unblock
 * @returns {Promise<Object>} Updated user
 */
export const unblockUser = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error('User not found');
  }

  // Check if user is not blocked
  if (user.status !== USER_STATUS.BLOCKED) {
    throw new Error('User is not blocked');
  }

  // Unblock the user
  user.status = USER_STATUS.ACTIVE;
  await user.save();

  return user;
};

/**
 * Get all vendor documents for EventsOffice/Admin to view/download (Req 76)
 * @returns {Promise<Array>} Array of vendors with their documents
 */
export const getAllVendorDocuments = async () => {
  const vendors = await User.find({ role: 'Vendor' })
    .select('_id email CompanyName taxCard companyLogo profilePicture createdAt')
    .lean();

  // Filter to only return vendors that have at least one document
  const vendorsWithDocuments = vendors.filter(vendor => 
    vendor.taxCard?.url || vendor.companyLogo?.url || vendor.profilePicture?.url
  );

  return vendorsWithDocuments.map(vendor => ({
    vendorId: vendor._id,
    vendorEmail: vendor.email,
    companyName: vendor.CompanyName || 'N/A',
    registeredAt: vendor.createdAt,
    documents: {
      taxCard: vendor.taxCard || null,
      companyLogo: vendor.companyLogo || null,
      profilePicture: vendor.profilePicture || null
    }
  }));
};

/**
 * Get all booth application documents for EventsOffice/Admin to view/download (Req 76)
 * @returns {Promise<Array>} Array of booth applications with attendee documents
 */
export const getAllBoothApplicationDocuments = async () => {
  const applications = await BoothApplication.find({})
    .populate('vendor', 'email CompanyName')
    .populate('event', 'name startDate')
    .select('_id vendor event attendees status boothSize submittedAt')
    .lean();

  // Filter to only return applications that have at least one attendee with ID document
  const applicationsWithDocuments = applications.filter(app => 
    app.attendees && app.attendees.some(attendee => attendee.idDocument?.url)
  );

  return applicationsWithDocuments.map(app => ({
    applicationId: app._id,
    vendorEmail: app.vendor?.email || 'N/A',
    companyName: app.vendor?.CompanyName || 'N/A',
    eventName: app.event?.name || 'Platform Booth',
    eventDate: app.event?.startDate || null,
    boothSize: app.boothSize || 'N/A',
    status: app.status,
    submittedAt: app.submittedAt,
    attendees: app.attendees
      .filter(attendee => attendee.idDocument?.url)
      .map(attendee => ({
        name: attendee.name,
        email: attendee.email,
        idDocument: attendee.idDocument
      }))
  }));
};
