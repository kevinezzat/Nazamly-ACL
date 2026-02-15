import Event from '../models/Event.js'; // Adjust the import path as needed
import BoothApplication from '../models/BoothApplication.js';
import { validateBazaarApplicationData, validatePlatformBoothApplicationData, validatePaginationQuery, validateApplicationsQuery, eventIdParamSchema, validateLoyaltyProgramApplication } from '../validators/ApplicationsValidator.js';
import {
  getUpcomingBazaars,
  findEventById,
  validateEventEligibility,
  findBazaarApplication,
  createBazaarApplication,
  getVendorApplications,
  findPendingPlatformApplication,
  createPlatformApplication,
  applyToLoyaltyProgram,
  getVendorLoyaltyApplications,
  getApprovedLoyaltyPartners,
  cancelLoyaltyProgram,
  createBoothPaymentIntent,
  finalizeCardPayment,
  cancelBoothApplication
} from '../services/vendorService.js';
import { getVendorDocuments as getVendorDocsService, updateVendorDocuments } from '../services/userService.js';
import { uploadVendorDocument, uploadAttendeeIdDocument } from '../config/cloudinary.js';

// View a list of upcoming bazaars with pagination
export const getUpcomingBazaarsHandler = async (req, res) => {
  try {
    // Validate query parameters
    const validationResult = validatePaginationQuery(req.query);

    if (!validationResult.isValid) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: validationResult.errors
      });
    }

    // Use sanitized data
    const { page, limit } = validationResult.sanitizedData;

  // Get upcoming bazaars from service
  const result = await getUpcomingBazaars({ page, limit });

    if (!result.bazaars || result.bazaars.length === 0) {
      return res.status(404).json({
        message: 'No upcoming bazaars found',
        data: []
      });
    }

    return res.status(200).json({
      message: 'Upcoming bazaars retrieved successfully',
      data: result.bazaars,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error fetching upcoming bazaars:', error);
    return res.status(500).json({
      message: 'Internal server error while fetching upcoming bazaars'
    });
  }
};

// Unified application handler - applies to bazaar or platform booth based on body.type
export const applyForBooth = async (req, res) => {
  try {
    // Parse attendees if it's a JSON string (from multipart/form-data)
    if (req.body.attendees && typeof req.body.attendees === 'string') {
      try {
        req.body.attendees = JSON.parse(req.body.attendees);
      } catch (parseError) {
        return res.status(400).json({
          message: 'Invalid attendees format',
          error: 'Attendees must be a valid JSON array'
        });
      }
    }

    const { type, eventId } = req.body;
    const vendorId = req.user._id;

    // Validate that type is provided
    if (!type) {
      return res.status(400).json({
        message: 'Application type is required',
        error: 'Please specify type as "bazaar" or "booth" in request body'
      });
    }

    // Branch based on application type
    if (type === 'bazaar') {
      // Apply to specific bazaar event
      if (!eventId) {
        return res.status(400).json({
          message: 'Event ID is required for bazaar applications',
          error: 'Please provide eventId in request body for bazaar applications'
        });
      }
      return await applyToBazaarLogic(req, res, { eventId, vendorId });
    } else if (type === 'booth') {
      // Apply for platform booth
      return await applyForPlatformBoothLogic(req, res, { vendorId });
    } else {
      return res.status(400).json({
        message: 'Invalid application type',
        error: 'Type must be either "bazaar" or "booth"'
      });
    }
  } catch (error) {
    console.error('Error in unified booth application:', error);
    return res.status(500).json({
      message: 'Internal server error while processing application'
    });
  }
};

// Helper function to process attendee ID uploads
const processAttendeeIdUploads = async (files, applicationId, attendees) => {
  if (!files || files.length === 0) {
    return { updated: false, attendees };
  }

  // Filter files to only get attendeeIds (upload.any() returns all files in flat array)
  // Trim fieldnames to handle accidental spaces in Postman
  const idFiles = files.filter(file => file.fieldname.trim() === 'attendeeIds');
  
  if (idFiles.length === 0) {
    return { updated: false, attendees };
  }

  const updatedAttendees = [...attendees];
  let uploadSuccessCount = 0;

  // Process each uploaded ID document
  for (let i = 0; i < idFiles.length && i < attendees.length; i++) {
    try {
      const uploadResult = await uploadAttendeeIdDocument(
        idFiles[i].buffer,
        applicationId,
        i,
        idFiles[i].mimetype
      );
      
      updatedAttendees[i] = {
        ...updatedAttendees[i],
        idDocument: {
          url: uploadResult.secure_url,
          publicId: uploadResult.public_id
        }
      };
      uploadSuccessCount++;
    } catch (uploadError) {
      console.error(`Error uploading ID for attendee ${i}:`, uploadError.message);
      // Continue with other uploads even if one fails
    }
  }

  return { updated: uploadSuccessCount > 0, attendees: updatedAttendees };
};

// Helper: Apply to bazaar logic (extracted from original applyToBazaar)
const applyToBazaarLogic = async (req, res, { eventId, vendorId }) => {
  // Validate input data - eventId comes from body, not params
  const validationResult = validateBazaarApplicationData({
    params: {}, // No URL params needed
    body: req.body // eventId is already in the body
  });

  if (!validationResult.isValid) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: validationResult.errors
    });
  }

  // Use sanitized data
  const { attendees, boothSize, eventId: validatedEventId } = validationResult.sanitizedData.body;
  const { boothCode } = validationResult.sanitizedData.body;
  
  // Use the validated eventId from the sanitized data
  const finalEventId = validatedEventId || eventId;

  // Find and validate event
  const event = await findEventById(finalEventId);
  const eventValidation = validateEventEligibility(event);
  
  if (!eventValidation.isValid) {
    return res.status(eventValidation.error === 'Event not found' ? 404 : 400).json({
      message: eventValidation.error
    });
  }

  // Check if vendor already applied to this event
  const existingApplication = await findBazaarApplication(vendorId, finalEventId);
  if (existingApplication) {
    return res.status(409).json({
      message: 'You have already applied to this bazaar',
      applicationId: existingApplication._id,
      status: existingApplication.status
    });
  }

  // Create booth application
  let boothApplication;
  try {
    boothApplication = await createBazaarApplication({
      vendorId,
      eventId: finalEventId,
      attendees,
      boothSize,
      boothCode
    });

    // Process attendee ID uploads if any files were provided
    const uploadResult = await processAttendeeIdUploads(
      req.files,
      boothApplication._id,
      boothApplication.attendees
    );

    // Update application with attendee ID documents if any were uploaded
    if (uploadResult.updated) {
      boothApplication.attendees = uploadResult.attendees;
      await boothApplication.save();
    }

  } catch (e) {
    if (e.code === 'BOOTH_TAKEN') {
      return res.status(409).json({ message: 'Selected booth is already taken' });
    }
    if (e.code === 'INVALID_BOOTH_CODE') {
      return res.status(400).json({ message: 'Invalid or blocked booth code' });
    }
    throw e;
  }

  return res.status(201).json({
    message: 'Bazaar booth application submitted successfully',
    data: {
      applicationId: boothApplication._id,
      applicationType: 'bazaar',
      status: boothApplication.status,
      submittedAt: boothApplication.submittedAt,
      event: boothApplication.event,
      attendees: boothApplication.attendees,
      boothSize: boothApplication.boothSize,
      boothCode: boothApplication.boothCode
    }
  });
};

// Helper: Apply for platform booth logic (extracted from original applyForPlatformBooth)
const applyForPlatformBoothLogic = async (req, res, { vendorId }) => {
  // Validate input data
  const validationResult = validatePlatformBoothApplicationData(req.body);

  if (!validationResult.isValid) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: validationResult.errors
    });
  }

  // Use sanitized data (no eventId)
  const { attendees, boothSize, setupDuration, setupLocation, boothCode } = validationResult.sanitizedData;

  // Check if vendor already has a pending platform booth application
  const existingPlatformApplication = await findPendingPlatformApplication(vendorId);
  if (existingPlatformApplication) {
    return res.status(409).json({
      message: 'You already have a pending platform booth application',
      applicationId: existingPlatformApplication._id,
      status: existingPlatformApplication.status
    });
  }

  // Create platform booth application
  let platformBoothApplication;
  try {
    platformBoothApplication = await createPlatformApplication({
      vendorId,
      attendees,
      boothSize,
      setupDuration,
      setupLocation,
      boothCode
    });

    // Process attendee ID uploads if any files were provided
    const uploadResult = await processAttendeeIdUploads(
      req.files,
      platformBoothApplication._id,
      platformBoothApplication.attendees
    );

    // Update application with attendee ID documents if any were uploaded
    if (uploadResult.updated) {
      platformBoothApplication.attendees = uploadResult.attendees;
      await platformBoothApplication.save();
    }

  } catch (e) {
    if (e.code === 'BOOTH_TAKEN') {
      return res.status(409).json({ message: 'Selected booth is already taken' });
    }
    if (e.code === 'INVALID_BOOTH_CODE') {
      return res.status(400).json({ message: 'Invalid or blocked booth code' });
    }
    throw e;
  }

  return res.status(201).json({
    message: 'Platform booth application submitted successfully',
    data: {
      applicationId: platformBoothApplication._id,
      applicationType: 'platform',
      status: platformBoothApplication.status,
      submittedAt: platformBoothApplication.submittedAt,
      attendees: platformBoothApplication.attendees,
      boothSize: platformBoothApplication.boothSize,
      setupDuration: platformBoothApplication.setupDuration,
      setupLocation: platformBoothApplication.setupLocation,
      event: platformBoothApplication.event,
      boothCode: platformBoothApplication.boothCode
    }
  });
};

// --- Booth Layout & Availability ---
// Hardcoded 12x12 with 4 blocked corners; dynamic availability from applications
const GRID_ROWS = 12;
const GRID_COLS = 12;
const ROW_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const gridRowLetter = (i) => ROW_LETTERS[i];
const blockedBooths = () => {
  const firstRow = gridRowLetter(0);
  const lastRow = gridRowLetter(GRID_ROWS - 1);
  return [
    `${firstRow}1`,
    `${firstRow}${GRID_COLS}`,
    `${lastRow}1`,
    `${lastRow}${GRID_COLS}`
  ];
};

export const getBazaarBoothLayout = async (req, res) => {
  try {
    const { error } = eventIdParamSchema.validate(req.params);
    if (error) return res.status(400).json({ message: error.details[0].message });

    const eventId = req.params.eventId;
    // Occupied booths for this event
    const taken = await BoothApplication.find({
      event: eventId,
      status: { $in: ['pending', 'on-hold', 'approved'] }
    })
      .select('boothCode status vendor')
      .populate('vendor', 'CompanyName')
      .lean();

    const blocked = blockedBooths();
    const occupancy = {};
    for (const t of taken) {
      occupancy[t.boothCode] = t.status; // pending | on-hold | approved
    }

    return res.status(200).json({
      layout: { rows: GRID_ROWS, cols: GRID_COLS, blocked, eventId },
      occupancy,
      lastUpdated: new Date().toISOString()
    });
  } catch (err) {
    console.error('Error fetching bazaar booth layout:', err);
    return res.status(500).json({ message: 'Internal server error while fetching booth layout' });
  }
};

export const getPlatformBoothLayout = async (req, res) => {
  try {
    const taken = await BoothApplication.find({
      event: { $exists: false },
      status: { $in: ['pending', 'on-hold', 'approved'] }
    })
      .select('boothCode status vendor')
      .populate('vendor', 'CompanyName')
      .lean();

    const blocked = blockedBooths();
    const occupancy = {};
    for (const t of taken) {
      occupancy[t.boothCode] = t.status;
    }

    return res.status(200).json({
      layout: { rows: GRID_ROWS, cols: GRID_COLS, blocked, eventId: null },
      occupancy,
      lastUpdated: new Date().toISOString()
    });
  } catch (err) {
    console.error('Error fetching platform booth layout:', err);
    return res.status(500).json({ message: 'Internal server error while fetching booth layout' });
  }
};

// View vendor's booth applications (filtered by status and/or type)
export const listVendorApplications = async (req, res) => {
  try {
    // Validate query params (status, type)
    const validationResult = validateApplicationsQuery(req.query);

    if (!validationResult.isValid) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: validationResult.errors
      });
    }

    const { status } = validationResult.sanitizedData;

    // Validate pagination params (page, limit)
    const pageValidation = validatePaginationQuery(req.query);
    if (!pageValidation.isValid) {
      return res.status(400).json({ message: 'Pagination validation failed', errors: pageValidation.errors });
    }

    const { page, limit } = pageValidation.sanitizedData;
    const vendorId = req.user._id;

    // Call service to get vendor applications with pagination
    const { applications, pagination } = await getVendorApplications(vendorId, { status }, { page, limit });

    if (!applications || applications.length === 0) {
      return res.status(404).json({
        message: 'No applications found'
      });
    }

    return res.status(200).json({
      message: 'Vendor applications retrieved successfully',
      data: applications,
      pagination
    });
  } catch (error) {
    console.error('Error fetching vendor applications:', error);
    return res.status(500).json({ message: 'Internal server error while fetching vendor applications' });
  }
};

// Apply for a platform booth (not tied to any specific event yet)
// NOTE: This function is now part of the unified applyForBooth handler
// Kept for backward compatibility if needed elsewhere
export const applyForPlatformBooth = async (req, res) => {
  const vendorId = req.user._id;
  return await applyForPlatformBoothLogic(req, res, { vendorId });
};

// Get vendor's uploaded documents
export const getVendorDocuments = async (req, res) => { 
  try {
    const vendorId = req.user._id;
    const documents = await getVendorDocsService(vendorId);
    
    return res.status(200).json({
      message: 'Vendor documents retrieved successfully',
      data: documents
    });
  } catch (error) {
    console.error('Error fetching vendor documents:', error);
    
    if (error.message === 'User not found') {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (error.message === 'User is not a vendor') {
      return res.status(403).json({ message: 'Access denied. User is not a vendor' });
    }
    
    return res.status(500).json({ 
      message: 'Internal server error while fetching vendor documents' 
    });
  }
};

// Admin / Events Office: view vendor documents by vendorId
// GET /api/vendor/:vendorId/documents (Roles: Admin, EventOffice)
export const adminGetVendorDocuments = async (req, res) => {
  try {
    const actingRole = String(req.user?.role || '').toLowerCase();
    if (!['admin','eventoffice'].includes(actingRole)) {
      return res.status(403).json({ message: 'Access denied. Requires Admin or EventOffice role.' });
    }
    const { vendorId } = req.params;
    if (!vendorId) {
      return res.status(400).json({ message: 'vendorId parameter is required' });
    }
    const docs = await getVendorDocsService(vendorId);
    return res.status(200).json({ message: 'Vendor documents retrieved successfully', data: docs });
  } catch (error) {
    console.error('Error (adminGetVendorDocuments):', error);
    if (error.message === 'User not found') {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    if (error.message === 'User is not a vendor') {
      return res.status(400).json({ message: 'Specified user is not a vendor' });
    }
    return res.status(500).json({ message: 'Internal server error while fetching vendor documents' });
  }
};

/**
 * Apply to GUC loyalty program
 * POST /api/vendor/loyalty-program/apply
 * Body: { discountRate, promoCode, termsAndConditions }
 */
export const applyToLoyaltyProgramHandler = async (req, res) => {
  try {
    // Validate request body
    const validationResult = validateLoyaltyProgramApplication(req.body);

    if (!validationResult.isValid) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: validationResult.errors
      });
    }

    const vendorId = req.user._id;
    const applicationData = validationResult.sanitizedData;

    // Create loyalty program participation
    const application = await applyToLoyaltyProgram(vendorId, applicationData);

    return res.status(201).json({
      message: 'Successfully joined the loyalty program!',
      data: application
    });
  } catch (error) {
    console.error('Error applying to loyalty program:', error);

    // Handle specific errors
    if (error.message.includes('already have')) {
      return res.status(409).json({
        message: error.message
      });
    }

    if (error.message.includes('promo code')) {
      return res.status(409).json({
        message: error.message
      });
    }

    return res.status(500).json({
      message: 'Internal server error while applying to loyalty program'
    });
  }
};

/**
 * Get vendor's loyalty program applications
 * GET /api/vendor/loyalty-program/applications
 */
export const getVendorLoyaltyApplicationsHandler = async (req, res) => {
  try {
    const vendorId = req.user._id;

    const participation = await getVendorLoyaltyApplications(vendorId);

    if (!participation) {
      return res.status(404).json({
        message: 'Not currently participating in loyalty program',
        data: null
      });
    }

    return res.status(200).json({
      message: 'Loyalty program participation retrieved successfully',
      data: participation
    });
  } catch (error) {
    console.error('Error fetching loyalty program applications:', error);
    return res.status(500).json({
      message: 'Internal server error while fetching loyalty program applications'
    });
  }
};

// Update a specific vendor document
export const updateVendorDocument = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { type } = req.params;
    
    // Validate document type
    const allowedTypes = ['taxCard', 'companyLogo', 'profilePicture'];
    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        message: 'Invalid document type',
        error: `Type must be one of: ${allowedTypes.join(', ')}`
      });
    }
    
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        message: 'No file uploaded',
        error: 'Please upload a file'
      });
    }
    
    try {
      // Upload the new document
      const uploadResult = await uploadVendorDocument(
        req.file.buffer,
        type,
        vendorId
      );
      
      // Update the user's document
      const documentData = {
        [type]: {
          url: uploadResult.secure_url,
          publicId: uploadResult.public_id
        }
      };
      
      await updateVendorDocuments(vendorId, documentData);
      
      return res.status(200).json({
        message: `${type} updated successfully`,
        data: documentData[type]
      });
      
    } catch (uploadError) {
      console.error('Error uploading document:', uploadError);
      return res.status(500).json({
        message: 'Failed to upload document',
        error: 'Please try again later'
      });
    }
    
  } catch (error) {
    console.error('Error updating vendor document:', error);
    
    if (error.message === 'User not found') {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (error.message === 'User is not a vendor') {
      return res.status(403).json({ message: 'Access denied. User is not a vendor' });
    }
    
    return res.status(500).json({ 
      message: 'Internal server error while updating vendor document' 
    });
  }
};
/**
 * Get all approved loyalty program partners (public endpoint)
 * GET /api/vendor/loyalty-program/partners
 */
export const getApprovedLoyaltyPartnersHandler = async (req, res) => {
  try {
    const partners = await getApprovedLoyaltyPartners();

    if (!partners || partners.length === 0) {
      return res.status(404).json({
        message: 'No loyalty program partners found',
        data: []
      });
    }

    return res.status(200).json({
      message: 'Active loyalty program partners retrieved successfully',
      data: partners
    });
  } catch (error) {
    console.error('Error fetching loyalty program partners:', error);
    return res.status(500).json({
      message: 'Internal server error while fetching loyalty program partners'
    });
  }
};

/**
 * Cancel vendor's loyalty program participation
 * DELETE /api/vendor/loyalty-program/cancel
 */
export const cancelLoyaltyProgramHandler = async (req, res) => {
  try {
    const vendorId = req.user._id;

    // Cancel the loyalty program participation
    const cancelledApplication = await cancelLoyaltyProgram(vendorId);

    return res.status(200).json({
      message: 'Successfully left the loyalty program',
      data: {
        applicationId: cancelledApplication._id,
        cancelledAt: cancelledApplication.deletedAt
      }
    });
  } catch (error) {
    console.error('Error cancelling loyalty program:', error);

    if (error.message.includes('No active loyalty program')) {
      return res.status(404).json({
        message: error.message
      });
    }

    return res.status(500).json({
      message: 'Internal server error while cancelling loyalty program'
    });
  }
};

/**
 * Verify booth attendee entry QR code
 * GET /api/vendor/verify-entry?token=...
 * Public endpoint - no authentication required (used by security at entrance)
 * 
 * Supports two token formats:
 * 1. JSON format (from backend qrCodeService): { type: 'booth-attendee-entry', applicationId, ... }
 * 2. Pipe-delimited format (from frontend): EXTVISITOR|eventId|timestamp
 */
export const verifyAttendeeEntry = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({
        success: false,
        allowed: false,
        message: 'No verification token provided'
      });
    }

    // Decode the base64 token
    let decoded;
    try {
      decoded = Buffer.from(token, 'base64').toString('utf-8');
      console.log('🔍 Decoded token string:', decoded);
    } catch (error) {
      console.error('❌ Token decode error:', error);
      return res.status(400).json({
        success: false,
        allowed: false,
        message: 'Invalid verification token encoding'
      });
    }

    // Check if it's an EXTVISITOR token (pipe-delimited format from frontend)
    if (decoded.startsWith('EXTVISITOR|')) {
      // Format: EXTVISITOR|eventId|timestamp
      const parts = decoded.split('|');
      if (parts.length !== 3) {
        return res.status(400).json({
          success: false,
          allowed: false,
          message: 'Invalid external visitor token format'
        });
      }

      const [, eventId, timestamp] = parts;
      console.log('🎫 External visitor token - Event:', eventId, 'Timestamp:', timestamp);

      // Find the event
      const event = await Event.findById(eventId)
        .select('name title type description location startDate endDate status price capacity');

      if (!event) {
        return res.status(404).json({
          success: false,
          allowed: false,
          message: 'Event not found'
        });
      }

      // Check if event is published
      if (event.status !== 'Published') {
        return res.status(403).json({
          success: false,
          allowed: false,
          message: 'Event is not currently active',
          details: { eventStatus: event.status }
        });
      }

      // Check if event hasn't ended
      const now = new Date();
      const eventEnd = new Date(event.endDate);
      if (now > eventEnd) {
        return res.status(403).json({
          success: false,
          allowed: false,
          message: 'This event has ended'
        });
      }

      // External visitor is allowed to view event info
      console.log('✅ External visitor access granted for event:', event.name || event.title);
      return res.status(200).json({
        success: true,
        allowed: true,
        message: '✅ External Visitor Access Granted',
        type: 'external-visitor',
        event: {
          id: event._id,
          name: event.name || event.title,
          type: event.type,
          description: event.description,
          location: event.location,
          startDate: event.startDate,
          endDate: event.endDate,
          price: event.price || 0,
          capacity: event.capacity
        }
      });
    }

    // Otherwise, try to parse as JSON (booth attendee token format)
    let verificationData;
    try {
      verificationData = JSON.parse(decoded);
      console.log('🔍 Decoded verification data:', verificationData);
    } catch (error) {
      console.error('❌ Token JSON parse error:', error);
      return res.status(400).json({
        success: false,
        allowed: false,
        message: 'Invalid verification token format'
      });
    }

    // Validate required fields
    if (!verificationData.applicationId || !verificationData.attendeeEmail || !verificationData.eventId) {
      console.error('❌ Missing required fields in token');
      return res.status(400).json({
        success: false,
        allowed: false,
        message: 'Invalid token data',
        details: verificationData
      });
    }

    // Find the booth application
    const application = await BoothApplication.findById(verificationData.applicationId)
      .populate('vendor', 'CompanyName email firstName lastName')
      .populate('event', 'title name date startDate location status');

    if (!application) {
      console.error('❌ Application not found:', verificationData.applicationId);
      return res.status(404).json({
        success: false,
        allowed: false,
        message: 'Booth application not found'
      });
    }

    console.log('✅ Found application:', application._id, 'Status:', application.status);
    console.log('📋 Attendees in application:', application.attendees.map(a => a.email));

    // Check if application is still approved
    if (application.status !== 'approved') {
      console.error('❌ Application not approved:', application.status);
      return res.status(403).json({
        success: false,
        allowed: false,
        message: 'Booth application is no longer approved',
        details: {
          status: application.status
        }
      });
    }

    // CRITICAL: Check if the attendee exists in THIS vendor's attendee list
    const attendee = application.attendees.find(
      a => a.email.toLowerCase() === verificationData.attendeeEmail.toLowerCase()
    );

    if (!attendee) {
      console.error('❌ Attendee not found in application attendees list');
      console.error('Looking for:', verificationData.attendeeEmail);
      console.error('Available attendees:', application.attendees.map(a => a.email));
      return res.status(403).json({
        success: false,
        allowed: false,
        message: 'Attendee not authorized - not found in vendor\'s attendee list',
        details: {
          attemptedEmail: verificationData.attendeeEmail,
          vendor: application.vendor.CompanyName,
          availableAttendees: application.attendees.map(a => a.email)
        }
      });
    }

    console.log('✅ Attendee found:', attendee.email);

    // Verify the attendee is claimed by the correct vendor
    const applicationVendorId = application.vendor._id.toString();
    const tokenVendorId = verificationData.vendorId;
    console.log('🔍 Vendor ID check - Application:', applicationVendorId, 'Token:', tokenVendorId);

    if (applicationVendorId !== tokenVendorId) {
      console.error('❌ Vendor ID mismatch');
      return res.status(403).json({
        success: false,
        allowed: false,
        message: 'Attendee does not belong to this vendor',
        details: {
          attendeeEmail: verificationData.attendeeEmail,
          applicationVendor: applicationVendorId,
          tokenVendor: tokenVendorId
        }
      });
    }

    console.log('✅ Vendor ID match confirmed');

    // Check if event is still active/published
    const event = application.event;
    console.log('🔍 Event status:', event.status);

    if (event.status !== 'Published') {
      console.error('❌ Event not published:', event.status);
      return res.status(403).json({
        success: false,
        allowed: false,
        message: 'Event is not currently active',
        details: {
          eventStatus: event.status
        }
      });
    }

    console.log('✅ All checks passed - Entry authorized!');

    // All checks passed - attendee is authorized to enter WITH THIS VENDOR
    return res.status(200).json({
      success: true,
      allowed: true,
      message: '✅ Entry Authorized',
      attendee: {
        name: attendee.name,
        email: attendee.email
      },
      vendor: {
        name: `${application.vendor.firstName || ''} ${application.vendor.lastName || ''}`.trim() || application.vendor.email,
        company: application.vendor.CompanyName || 'Vendor'
      },
      event: {
        name: event.title || event.name,
        date: event.date || event.startDate,
        location: event.location
      },
      booth: {
        code: application.boothCode || 'TBD',
        size: application.boothSize || 'N/A'
      }
    });

  } catch (error) {
    console.error('Error verifying attendee entry:', error);
    return res.status(500).json({
      success: false,
      allowed: false,
      message: 'Server error during verification',
      error: error.message
    });
  }
};

/**
 * Create payment intent for booth participation fee
 * POST /api/vendor/applications/:id/payment-intent
 */
export const createPaymentIntentHandler = async (req, res) => {
  try {
    const { id: applicationId } = req.params;
    const vendorId = req.user._id;

    const paymentIntent = await createBoothPaymentIntent(applicationId, vendorId);

    return res.status(200).json({
      message: 'Payment intent created successfully',
      data: paymentIntent
    });
  } catch (error) {
    console.error('Error creating booth payment intent:', error);
    
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      message: error.message || 'Failed to create payment intent'
    });
  }
};

/**
 * Finalize card payment for booth participation fee
 * POST /api/vendor/applications/:id/finalize-payment
 */
export const finalizePaymentHandler = async (req, res) => {
  try {
    const { id: applicationId } = req.params;
    const vendorId = req.user._id;
    const { paymentIntentId } = req.body;

    if (!paymentIntentId) {
      return res.status(400).json({
        message: 'Payment intent ID is required'
      });
    }

    const application = await finalizeCardPayment(applicationId, vendorId, paymentIntentId);

    return res.status(200).json({
      message: 'Participation fee paid successfully',
      data: application
    });
  } catch (error) {
    console.error('Error finalizing card payment:', error);
    
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      message: error.message || 'Payment confirmation failed'
    });
  }
};

/**
 * Cancel booth application
 * DELETE /api/vendor/me/applications/:id
 * Only allowed if participation fee has NOT been paid
 */
export const cancelBoothApplicationHandler = async (req, res) => {
  try {
    const { id: applicationId } = req.params;
    const vendorId = req.user._id;

    const cancelledApplication = await cancelBoothApplication(applicationId, vendorId);

    return res.status(200).json({
      message: 'Application cancelled successfully',
      data: {
        applicationId: cancelledApplication._id,
        status: cancelledApplication.status,
        eventName: cancelledApplication.event?.name || 'Platform Booth',
        cancelledAt: new Date()
      }
    });
  } catch (error) {
    console.error('Error cancelling booth application:', error);
    
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      message: error.message || 'Failed to cancel application'
    });
  }
};

/**
 * Confirm payment intent for testing (DEVELOPMENT ONLY)
 * WARNING: Remove this endpoint before production deployment
 * POST /api/vendor/applications/:id/test-confirm-payment
 */
export const confirmPaymentTestHandler = async (req, res) => {
  // Block in production
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      message: 'This endpoint is not available in production'
    });
  }

  try {
    const { paymentIntentId } = req.body;

    if (!paymentIntentId) {
      return res.status(400).json({
        message: 'Payment intent ID is required'
      });
    }

    const stripeService = await import('../services/stripeService.js');
    const confirmedIntent = await stripeService.confirmPaymentIntentForTesting(paymentIntentId);

    return res.status(200).json({
      message: '⚠️ TEST ONLY - Payment confirmed with test card',
      status: confirmedIntent.status,
      paymentIntentId: confirmedIntent.id,
      warning: 'This is a test endpoint. Use real Stripe integration in production.'
    });
  } catch (error) {
    console.error('Error confirming payment for testing:', error);
    
    return res.status(500).json({
      message: error.message || 'Failed to confirm payment'
    });
  }
};
