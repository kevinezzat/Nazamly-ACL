/**
 * Vendor service layer
 * Handles all database operations related to vendor functionality
 */

import Event from '../models/Event.js';
import BoothApplication from '../models/BoothApplication.js';
import LoyaltyProgramApplication from '../models/LoyaltyProgramApplication.js';
import Transaction from '../models/Transaction.js';
import { notifyUsersOfNewLoyaltyPartner, notifyEventOfficeOfVendorApplication } from './notificationService.js';

/**
 * Calculate participation fee for platform booth based on duration and location
 * @param {number} setupDuration - Duration in weeks
 * @param {string} setupLocation - Location name
 * @returns {number} Calculated fee
 */
const calculatePlatformBoothFee = (setupDuration, setupLocation) => {
  try {
    const pricingConfig = JSON.parse(process.env.PLATFORM_BOOTH_PRICING || '{"baseFee":50,"durationMultiplier":25,"locationMultipliers":{"Main Campus":1.5,"D5":1.3,"C5":1.2,"Student Center":1.4,"Other":1.0}}');
    
    const baseFee = pricingConfig.baseFee || 50;
    const durationMultiplier = pricingConfig.durationMultiplier || 25;
    const locationMultipliers = pricingConfig.locationMultipliers || {};
    
    // Calculate duration component (per week)
    const durationCost = setupDuration * durationMultiplier;
    
    // Get location multiplier (default to 1.0 if not found)
    const locationMultiplier = locationMultipliers[setupLocation] || locationMultipliers['Other'] || 1.0;
    
    // Total: (baseFee + durationCost) * locationMultiplier
    const totalFee = (baseFee + durationCost) * locationMultiplier;
    
    return Math.round(totalFee * 100) / 100; // Round to 2 decimal places
  } catch (error) {
    console.error('Error calculating platform booth fee:', error);
    // Fallback to fixed fee if config parsing fails
    return parseFloat(process.env.PLATFORM_BOOTH_FEE) || 100;
  }
};

/**
 * Calculate participation fee for bazaar booth based on size and event location
 * @param {string} boothSize - Booth size (e.g., "Small (2x2m)")
 * @param {string} eventLocation - Event location name
 * @returns {number} Calculated fee
 */
const calculateBazaarBoothFee = (boothSize, eventLocation) => {
  try {
    const pricingConfig = JSON.parse(process.env.BAZAAR_BOOTH_PRICING || '{"baseFee":30,"sizeMultipliers":{"Small (2x2m)":1.0,"Medium (3x3m)":1.5,"Large (4x4m)":2.0,"Extra Large (5x5m)":2.5},"locationMultipliers":{"Main Campus":1.5,"D5":1.3,"C5":1.2,"Student Center":1.4,"Other":1.0}}');
    
    const baseFee = pricingConfig.baseFee || 30;
    const sizeMultipliers = pricingConfig.sizeMultipliers || {};
    const locationMultipliers = pricingConfig.locationMultipliers || {};
    
    // Get size multiplier (default to 1.0 if not found)
    const sizeMultiplier = sizeMultipliers[boothSize] || 1.0;
    
    // Get location multiplier (default to 1.0 if not found)
    const locationMultiplier = locationMultipliers[eventLocation] || locationMultipliers['Other'] || 1.0;
    
    // Total: baseFee * sizeMultiplier * locationMultiplier
    const totalFee = baseFee * sizeMultiplier * locationMultiplier;
    
    return Math.round(totalFee * 100) / 100; // Round to 2 decimal places
  } catch (error) {
    console.error('Error calculating bazaar booth fee:', error);
    // Fallback to 0 if config parsing fails
    return 0;
  }
};

// --- Hardcoded 12x12 grid config (MVP) ---
const GRID_ROWS = 12;
const GRID_COLS = 12;
const ROW_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const rowToIndex = (letter) => ROW_LETTERS.indexOf(letter);
const isValidBoothCode = (code) => {
  if (typeof code !== 'string') return false;
  const m = code.match(/^([A-Z]{1,2})([1-9][0-9]?)$/);
  if (!m) return false;
  const rowLetter = m[1];
  const col = parseInt(m[2], 10);
  // Support only single-letter rows A-L for 12x12
  if (rowLetter.length !== 1) return false;
  const rowIndex = rowToIndex(rowLetter);
  return rowIndex >= 0 && rowIndex < GRID_ROWS && col >= 1 && col <= GRID_COLS;
};
const getBlockedBooths = () => {
  // Four corners are blocked: A1, A12, L1, L12
  const firstRow = ROW_LETTERS[0]; // A
  const lastRow = ROW_LETTERS[GRID_ROWS - 1]; // L for 12x12
  return [
    `${firstRow}1`,
    `${firstRow}${GRID_COLS}`,
    `${lastRow}1`,
    `${lastRow}${GRID_COLS}`
  ];
};
const isBlockedBooth = (code) => getBlockedBooths().includes(code);

/**
 * Get upcoming bazaar events with pagination
 * @param {Object} options - Query options
 * @param {number} options.page - Page number
 * @param {number} options.limit - Items per page
 * @returns {Promise<Object>} Object containing bazaars and pagination info
 */
export const getUpcomingBazaars = async ({ page = 1, limit = 10 }) => {
  const now = new Date();
  const skip = (page - 1) * limit;

  // Query to find bazaar events starting in the future and active
  const upcomingBazaars = await Event.find({
    type: { $eq: 'Bazaar' },
    startDate: { $gt: now },
    status: 'Published'
  })
    .select('name startDate endDate location description')
    .sort({ startDate: 1 })
    .skip(skip)
    .limit(limit)
    .lean()
    .exec();

  // Total documents count for pagination metadata
  const totalCount = await Event.countDocuments({
    type: { $eq: 'Bazaar' },
    startDate: { $gt: now },
    status: 'Published'
  });

  // Attach approved vendors to each bazaar
  if (upcomingBazaars.length) {
    const eventIds = upcomingBazaars.map(e => e._id);
    const approvedApps = await BoothApplication.find({
      event: { $in: eventIds },
      status: 'approved'
    })
      .populate('vendor', 'CompanyName')
      .select('event vendor')
      .lean()
      .exec();

    const vendorsByEvent = approvedApps.reduce((acc, app) => {
      const key = String(app.event);
      if (!acc[key]) acc[key] = [];
      const name = app.vendor?.CompanyName;
      if (name) acc[key].push(name);
      return acc;
    }, {});

    for (const bazaar of upcomingBazaars) {
      const key = String(bazaar._id);
      // Deduplicate and attach only company names
      const names = vendorsByEvent[key] || [];
      bazaar.vendors = Array.from(new Set(names));
    }
  }

  return {
    bazaars: upcomingBazaars,
    pagination: {
      total: totalCount,
      page,
      limit,
      pages: Math.ceil(totalCount / limit)
    }
  };
};

/**
 * Find an event by ID
 * @param {string} eventId - Event ID
 * @returns {Promise<Object|null>} Event object or null
 */
export const findEventById = async (eventId) => {
  return await Event.findById(eventId);
};

/**
 * Check if vendor already has an application for a specific event
 * @param {string} vendorId - Vendor ID
 * @param {string} eventId - Event ID
 * @returns {Promise<Object|null>} BoothApplication object or null
 */
export const findBazaarApplication = async (vendorId, eventId) => {
  return await BoothApplication.findOne({
    vendor: vendorId,
    event: eventId
  });
};

/**
 * Check if vendor has a pending platform booth application
 * @param {string} vendorId - Vendor ID
 * @returns {Promise<Object|null>} BoothApplication object or null
 */
export const findPendingPlatformApplication = async (vendorId) => {
  return await BoothApplication.findOne({
    vendor: vendorId,
    event: { $exists: false },
    status: 'pending'
  });
};

/**
 * Create a new bazaar booth application
 * @param {Object} applicationData - Application data
 * @param {string} applicationData.vendorId - Vendor ID
 * @param {string} applicationData.eventId - Event ID
 * @param {Array} applicationData.attendees - List of attendees
 * @param {string} applicationData.boothSize - Booth size
 * @returns {Promise<Object>} Created booth application
 */
export const createBazaarApplication = async ({
  vendorId,
  eventId,
  attendees,
  boothSize,
  boothCode
}) => {
  // Fetch event to get participationFee
  const event = await Event.findById(eventId);
  if (!event) {
    const err = new Error('Event not found');
    err.code = 'EVENT_NOT_FOUND';
    throw err;
  }

  // Validate booth code against layout (only if provided)
  if (boothCode) {
    if (!isValidBoothCode(boothCode) || isBlockedBooth(boothCode)) {
      const err = new Error('Invalid or blocked booth code');
      err.code = 'INVALID_BOOTH_CODE';
      throw err;
    }

    // Check if booth already taken for this event (pending/on-hold/approved)
    const taken = await BoothApplication.findOne({
      event: eventId,
      boothCode,
      status: { $in: ['pending', 'on-hold', 'approved'] }
    }).lean();
    if (taken) {
      const err = new Error('Booth already taken');
      err.code = 'BOOTH_TAKEN';
      throw err;
    }
  }

  // Calculate participation fee based on booth size and event location
  const calculatedFee = calculateBazaarBoothFee(boothSize, event.location);
  
  const boothApplication = new BoothApplication({
    vendor: vendorId,
    event: eventId,
    boothCode,
    attendees: attendees,
    boothSize: boothSize,
    status: 'pending',
    applicationType: 'bazaar',
    participationFee: calculatedFee
  });

  await boothApplication.save();

  // Populate vendor and event details
  await boothApplication.populate('vendor', 'firstName lastName CompanyName email');
  await boothApplication.populate('event', 'name startDate endDate location');

  // Notify EventsOffice and Admin about the new pending application (Req 74)
  try {
    await notifyEventOfficeOfVendorApplication(boothApplication);
  } catch (notificationError) {
    console.error('Failed to send vendor application notifications:', notificationError);
    // Don't throw - application was created successfully
  }

  return boothApplication;
};

/**
 * Create a new platform booth application
 * @param {Object} applicationData - Application data
 * @param {string} applicationData.vendorId - Vendor ID
 * @param {Array} applicationData.attendees - List of attendees
 * @param {string} applicationData.boothSize - Booth size
 * @param {number} applicationData.setupDuration - Setup duration in hours
 * @param {string} applicationData.setupLocation - Setup location
 * @returns {Promise<Object>} Created booth application
 */
export const createPlatformApplication = async ({
  vendorId,
  attendees,
  boothSize,
  setupDuration,
  setupLocation,
  boothCode
}) => {
  // Validate booth code against layout (only if provided)
  if (boothCode) {
    if (!isValidBoothCode(boothCode) || isBlockedBooth(boothCode)) {
      const err = new Error('Invalid or blocked booth code');
      err.code = 'INVALID_BOOTH_CODE';
      throw err;
    }

    // Check if booth already taken in platform grid (event is null/absent)
    const taken = await BoothApplication.findOne({
      event: { $exists: false },
      boothCode,
      status: { $in: ['pending', 'on-hold', 'approved'] }
    }).lean();
    if (taken) {
      const err = new Error('Booth already taken');
      err.code = 'BOOTH_TAKEN';
      throw err;
    }
  }

  // Calculate platform booth fee based on duration and location
  const calculatedFee = calculatePlatformBoothFee(setupDuration, setupLocation);

  const platformBoothApplication = new BoothApplication({
    vendor: vendorId,
    boothCode,
    attendees,
    boothSize,
    setupDuration,
    setupLocation,
    status: 'pending',
    applicationType: 'platform',
    participationFee: calculatedFee
  });

  await platformBoothApplication.save();

  // Populate vendor and event details
  await platformBoothApplication.populate('vendor', 'firstName lastName CompanyName email');
  await platformBoothApplication.populate('event', 'name startDate endDate location type');

  // Notify EventsOffice and Admin about the new pending application (Req 74)
  try {
    await notifyEventOfficeOfVendorApplication(platformBoothApplication);
  } catch (notificationError) {
    console.error('Failed to send vendor application notifications:', notificationError);
    // Don't throw - application was created successfully
  }

  return platformBoothApplication;
};

/**
 * Get vendor's booth applications
 * @param {string} vendorId - Vendor ID
 * @param {Object} options - Query options
 * @param {string} options.status - Filter by status (optional)
 * @param {string} options.type - Filter by type: 'bazaar' or 'platform' (optional)
 * @returns {Promise<Array>} Array of booth applications
 */
export const getVendorApplications = async (
  vendorId,
  { status } = {},
  { page = 1, limit = 10 } = {}
) => {
  const query = { vendor: vendorId };

  // Filter by status if provided
  if (status) {
    query.status = status;
  }

  const skip = (page - 1) * limit;

  const [applications, totalCount] = await Promise.all([
    BoothApplication.find(query)
      .populate('vendor', 'firstName lastName CompanyName email')
      .populate('event', 'name startDate endDate location')
      .sort({ submittedAt: -1 })
      .skip(skip)
      .limit(limit)
      .exec(),
    BoothApplication.countDocuments(query)
  ]);

  // Check payment status for each application
  const Transaction = (await import('../models/Transaction.js')).default;
  const applicationsWithPaymentStatus = await Promise.all(
    applications.map(async (app) => {
      const appObj = app.toObject();
      
      // Check if payment exists for this application
      const existingPayment = await Transaction.findOne({
        user: app.vendor._id,
        'metadata.application': app._id,
        type: 'PAYMENT'
      });
      
      appObj.isPaid = !!existingPayment;
      return appObj;
    })
  );

  return {
    applications: applicationsWithPaymentStatus,
    pagination: {
      total: totalCount,
      page,
      limit,
      pages: Math.ceil(totalCount / limit)
    }
  };
};

/**
 * Update booth application status
 * @param {string} applicationId - Application ID
 * @param {string} status - New status ('pending', 'approved', 'rejected')
 * @returns {Promise<Object>} Updated booth application
 */
export const updateApplicationStatus = async (applicationId, status) => {
  return await BoothApplication.findByIdAndUpdate(
    applicationId,
    { status },
    { new: true, runValidators: true }
  )
    .populate('vendor', 'firstName lastName CompanyName email')
    .populate('event', 'name startDate endDate location');
};

/**
 * Cancel booth application (only if not paid)
 * @param {string} applicationId - Application ID
 * @param {string} vendorId - Vendor ID (for authorization)
 * @returns {Promise<Object>} Cancelled application
 * @throws {Error} If application not found, not owned by vendor, already paid, or rejected
 */
export const cancelBoothApplication = async (applicationId, vendorId) => {
  // Find the application
  const application = await BoothApplication.findOne({
    _id: applicationId,
    vendor: vendorId
  }).populate('event', 'name startDate location');

  if (!application) {
    const error = new Error('Application not found or you do not have permission to cancel it');
    error.statusCode = 404;
    throw error;
  }

  // Cannot cancel rejected applications
  if (application.status === 'rejected') {
    const error = new Error('Cannot cancel a rejected application');
    error.statusCode = 400;
    throw error;
  }

  // Check if payment has been made
  const existingPayment = await Transaction.findOne({
    user: vendorId,
    'metadata.application': applicationId,
    type: 'PAYMENT'
  });

  if (existingPayment) {
    const error = new Error('Cannot cancel application - participation fee has already been paid. Please contact admin for refund.');
    error.statusCode = 400;
    throw error;
  }

  // Delete the application
  await BoothApplication.findByIdAndDelete(applicationId);

  return application;
};

/**
 * Validate event eligibility for bazaar application
 * @param {Object} event - Event object
 * @returns {Object} Validation result
 */
export const validateEventEligibility = (event) => {
  if (!event) {
    return {
      isValid: false,
      error: 'Event not found'
    };
  }

  if (event.type !== 'Bazaar') {
    return {
      isValid: false,
      error: 'Can only apply to bazaar events'
    };
  }

  if (event.status !== 'Published') {
    return {
      isValid: false,
      error: 'Cannot apply to unpublished events'
    };
  }

  const now = new Date();
  if (event.startDate <= now) {
    return {
      isValid: false,
      error: 'Cannot apply to events that have already started'
    };
  }

  if (event.registrationDeadline && event.registrationDeadline <= now) {
    return {
      isValid: false,
      error: 'Registration deadline has passed'
    };
  }

  return {
    isValid: true,
    error: null
  };
};

/**
 * Apply to GUC loyalty program
 * @param {string} vendorId - Vendor user ID
 * @param {Object} applicationData - Application data (discountRate, promoCode, termsAndConditions)
 * @returns {Promise<Object>} Created participation
 */
export const applyToLoyaltyProgram = async (vendorId, applicationData) => {
  // Check if vendor already has an active participation
  const existingParticipation = await LoyaltyProgramApplication.findOne({
    vendor: vendorId
  });

  if (existingParticipation) {
    throw new Error('You are already participating in the loyalty program');
  }

  // Check if promo code is already taken
  const existingPromoCode = await LoyaltyProgramApplication.findOne({
    promoCode: applicationData.promoCode.toUpperCase()
  });

  if (existingPromoCode) {
    throw new Error('This promo code is already in use. Please choose a different one.');
  }

  // Create the participation (immediate, no approval needed)
  const participation = new LoyaltyProgramApplication({
    vendor: vendorId,
    discountRate: applicationData.discountRate,
    promoCode: applicationData.promoCode.toUpperCase(),
    termsAndConditions: applicationData.termsAndConditions
  });

  await participation.save();

  // Populate vendor details
  await participation.populate('vendor', 'CompanyName email');

  // Notify all eligible users (Student/Staff/TA/Professor) about the new partner (Req 73)
  try {
    await notifyUsersOfNewLoyaltyPartner(participation);
  } catch (notificationError) {
    console.error('Failed to send loyalty partner notifications:', notificationError);
    // Don't throw - participation was created successfully
  }

  return participation;
};

/**
 * Get vendor's loyalty program participation
 * @param {string} vendorId - Vendor user ID
 * @returns {Promise<Object|null>} Participation details or null
 */
export const getVendorLoyaltyApplications = async (vendorId) => {
  const participation = await LoyaltyProgramApplication.findOne({
    vendor: vendorId
  })
    .populate('vendor', 'CompanyName email')
    .sort({ createdAt: -1 })
    .lean();

  return participation;
};

/**
 * Get all active loyalty program partners (public)
 * @returns {Promise<Array>} List of active loyalty program partners
 */
export const getApprovedLoyaltyPartners = async () => {
  const partners = await LoyaltyProgramApplication.find()
    .populate('vendor', 'CompanyName email')
    .sort({ createdAt: -1 })
    .lean();

  return partners;
};

/**
 * Cancel vendor's loyalty program participation
 * @param {string} vendorId - Vendor user ID
 * @returns {Promise<Object>} Cancelled participation
 */
export const cancelLoyaltyProgram = async (vendorId) => {
  // Find active participation
  const participation = await LoyaltyProgramApplication.findOne({
    vendor: vendorId
  });

  if (!participation) {
    throw new Error('No active loyalty program participation found');
  }

  // Soft delete the participation
  await participation.softDelete();

  return participation;
};

/**
 * Create Stripe payment intent for booth participation fee
 */
export const createBoothPaymentIntent = async (applicationId, vendorId) => {
  const stripeService = await import('./stripeService.js');
  const Transaction = (await import('../models/Transaction.js')).default;
  
  const application = await BoothApplication.findOne({
    _id: applicationId,
    vendor: vendorId
  }).populate('vendor', 'CompanyName email firstName lastName')
   .populate('event', 'name startDate location');

  if (!application) {
    const error = new Error('Booth application not found');
    error.statusCode = 404;
    throw error;
  }

  if (application.status !== 'approved') {
    const error = new Error('Only approved applications can be paid');
    error.statusCode = 400;
    throw error;
  }

  // Check if already paid by looking for transaction
  const existingPayment = await Transaction.findOne({
    user: vendorId,
    'metadata.application': applicationId,
    type: 'PAYMENT'
  });

  if (existingPayment) {
    const error = new Error('Participation fee already paid');
    error.statusCode = 400;
    throw error;
  }

  if (!application.participationFee || application.participationFee <= 0) {
    const error = new Error('No participation fee set for this application');
    error.statusCode = 400;
    throw error;
  }

  const vendor = application.vendor;
  const eventName = application.event?.name || 'Platform Booth';

  const paymentIntent = await stripeService.createPaymentIntent(
    application.participationFee,
    'usd',
    {
      applicationId: String(applicationId),
      vendorId: String(vendorId),
      vendorCompany: vendor.CompanyName || `${vendor.firstName} ${vendor.lastName}`,
      vendorEmail: vendor.email,
      eventName: eventName,
      boothSize: application.boothSize || '',
      participationFee: String(application.participationFee)
    }
  );

  return {
    clientSecret: paymentIntent.clientSecret,
    paymentIntentId: paymentIntent.paymentIntentId,
    amount: application.participationFee,
    applicationId: applicationId
  };
};

/**
 * Finalize card payment for booth participation fee
 */
export const finalizeCardPayment = async (applicationId, vendorId, paymentIntentId) => {
  const stripeService = await import('./stripeService.js');
  const walletService = await import('./walletService.js');
  const emailService = await import('./emailService.js');
  const rewardPointsService = await import('./rewardPointsService.js');
  const { generateBoothAttendeesQRCodes } = await import('./qrCodeService.js');
  const { sendVisitorQRCodesToVendor } = await import('./notificationService.js');
  const Transaction = (await import('../models/Transaction.js')).default;
  
  const application = await BoothApplication.findOne({
    _id: applicationId,
    vendor: vendorId
  }).populate('vendor', 'CompanyName email firstName lastName')
   .populate('event', 'name startDate location type');

  if (!application) {
    const error = new Error('Booth application not found');
    error.statusCode = 404;
    throw error;
  }

  if (application.status !== 'approved') {
    const error = new Error('Only approved applications can be paid');
    error.statusCode = 400;
    throw error;
  }

  // Check if already paid by looking for transaction
  const existingPayment = await Transaction.findOne({
    user: vendorId,
    'metadata.application': applicationId,
    type: 'PAYMENT'
  });

  if (existingPayment) {
    const error = new Error('Participation fee already paid');
    error.statusCode = 400;
    throw error;
  }

  const paymentIntent = await stripeService.retrievePaymentIntent(paymentIntentId);

  console.log(`Payment Intent Status: ${paymentIntent.status}, ID: ${paymentIntentId}`);

  if (paymentIntent.status !== 'succeeded') {
    const error = new Error(`Payment not completed. Current status: ${paymentIntent.status}. Please complete the payment first.`);
    error.statusCode = 400;
    throw error;
  }

  const paidAmount = paymentIntent.amount / 100;
  if (Math.abs(paidAmount - application.participationFee) > 0.01) {
    const error = new Error('Payment amount mismatch');
    error.statusCode = 400;
    throw error;
  }

  const vendor = application.vendor;
  const eventName = application.event?.name || 'Platform Booth';

  // Create transaction record for audit trail (doesn't affect wallet balance)
  await walletService.createTransaction(
    vendorId,
    'PAYMENT',
    paidAmount,
    `Participation fee for ${eventName} (Card Payment)`,
    {
      application: applicationId,
      event: application.event?._id,
      eventName: eventName,
      paymentMethod: 'Card',
      stripePaymentIntentId: paymentIntentId
    },
    null,
    null,
    null
  );

  await emailService.sendPaymentReceiptEmail({
    to: vendor.email,
    firstName: vendor.CompanyName || vendor.firstName,
    event: {
      name: eventName,
      type: application.event?.type || 'Booth',
      startDate: application.event?.startDate,
      location: application.event?.location || 'TBD'
    },
    payment: {
      amount: paidAmount,
      method: 'Card',
      paidAt: new Date(),
      transactionId: paymentIntentId
    },
    registrationId: applicationId
  });

  if (application.event && ['Bazaar', 'Booth'].includes(application.event.type)) {
    try {
      console.log(`Generating QR codes for paid application: ${application._id}`);
      const qrCodes = await generateBoothAttendeesQRCodes(application._id);
      
      if (qrCodes && qrCodes.length > 0) {
        await sendVisitorQRCodesToVendor(application, qrCodes);
        console.log(`✅ Sent ${qrCodes.length} QR codes to vendor after payment`);
      }
    } catch (qrError) {
      console.error('Failed to generate/send QR codes after payment:', qrError);
    }
  }

  // Award reward points for booth participation fee (async, non-blocking)
  try {
    await rewardPointsService.awardPointsForEvent(
      vendorId,
      paidAmount, // Amount spent in EGP
      application.event?._id, // Event ID
      'Booth', // Event type
      eventName // Event name
    );
  } catch (pointsError) {
    console.error('Error awarding reward points:', pointsError);
    // Don't fail the payment finalization if points award fails
  }

  return await BoothApplication.findById(applicationId)
    .populate('vendor', 'CompanyName email firstName lastName')
    .populate('event', 'name type location startDate endDate');
};

