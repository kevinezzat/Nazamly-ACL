import QRCode from 'qrcode';
import Event from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import BoothApplication from '../models/BoothApplication.js';

/**
 * Generate QR code for external visitors to bazaars and career fairs (Requirement 51)
 * Events Office can generate QR codes that external visitors can scan to access event details
 * @param {string} eventId - Event ID
 * @param {string} userId - User ID (Events Office user)
 * @returns {Promise<Object>} QR code data URL and event info
 */
export const generateEventQRCode = async (eventId, userId) => {
  // 1. Find the event
  const event = await Event.findById(eventId).select('name type location startDate endDate status');

  if (!event) {
    throw new Error('Event not found');
  }

  // 2. Verify event is a Bazaar or Conference (career fair type)
  // Based on requirement, QR codes are for bazaars and career fairs
  if (!['Bazaar', 'Conference'].includes(event.type)) {
    throw new Error('QR codes can only be generated for Bazaars and Conferences (career fairs)');
  }

  // 3. Verify event is published (only published events should have QR codes)
  if (event.status !== 'Published') {
    throw new Error('QR codes can only be generated for published events');
  }

  // 4. Generate verification token for external visitor access
  // Token contains event data and timestamp for security
  const tokenData = {
    type: 'external-visitor',
    eventId: event._id.toString(),
    eventName: event.name,
    eventType: event.type,
    generatedBy: userId,
    generatedAt: new Date().toISOString(),
    expiresAt: new Date(event.endDate).toISOString() // Token valid until event ends
  };
  
  // Encode token as base64
  const token = Buffer.from(JSON.stringify(tokenData)).toString('base64');

  // 5. Generate the QR code URL with token
  // This URL will point to a public-facing external visitor registration/info page
  // Format: https://yourdomain.com/events/external?token={token}
  const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const externalVisitorUrl = `${baseUrl}/events/external?token=${token}`;

  // 6. Generate QR code as data URL (can be embedded in img src)
  const qrCodeDataUrl = await QRCode.toDataURL(externalVisitorUrl, {
    errorCorrectionLevel: 'M',
    type: 'image/png',
    width: 300,
    margin: 2,
    color: {
      dark: '#000000',
      light: '#FFFFFF'
    }
  });

  // 7. Return QR code and event details
  return {
    qrCode: qrCodeDataUrl,
    url: externalVisitorUrl,
    token: token,
    event: {
      id: event._id,
      name: event.name,
      type: event.type,
      location: event.location,
      startDate: event.startDate,
      endDate: event.endDate
    },
    generatedBy: userId,
    generatedAt: new Date()
  };
};

/**
 * Generate QR code as buffer (for download)
 * @param {string} eventId - Event ID
 * @returns {Promise<Buffer>} QR code PNG buffer
 */
export const generateEventQRCodeBuffer = async (eventId) => {
  const event = await Event.findById(eventId).select('name type startDate endDate status');

  if (!event) {
    throw new Error('Event not found');
  }

  if (!['Bazaar', 'Conference'].includes(event.type)) {
    throw new Error('QR codes can only be generated for Bazaars and Conferences (career fairs)');
  }

  if (event.status !== 'Published') {
    throw new Error('QR codes can only be generated for published events');
  }

  // Generate verification token
  const tokenData = {
    type: 'external-visitor',
    eventId: event._id.toString(),
    eventName: event.name,
    eventType: event.type,
    generatedAt: new Date().toISOString(),
    expiresAt: new Date(event.endDate).toISOString()
  };
  
  const token = Buffer.from(JSON.stringify(tokenData)).toString('base64');
  const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const externalVisitorUrl = `${baseUrl}/events/external?token=${token}`;

  // Generate QR code as PNG buffer
  const buffer = await QRCode.toBuffer(externalVisitorUrl, {
    errorCorrectionLevel: 'M',
    type: 'png',
    width: 300,
    margin: 2
  });

  return buffer;
};

/**
 * Generate QR codes for all registered visitors to an event
 * Used by vendors to track visitor attendance at their booth/bazaar
 * @param {string} eventId - Event ID
 * @returns {Promise<Array>} Array of visitor QR codes with visitor data
 */
export const generateVisitorQRCodes = async (eventId) => {
  console.log(`🔍 Searching for registrations with eventId: ${eventId}`);
  
  // Find all registered visitors for this event
  const registrations = await EventRegistration.find({
    event: eventId,
    status: 'Registered'
  })
    .populate('user', 'firstName lastName email universityId role')
    .lean();

  console.log(`📊 Found ${registrations.length} registrations for event ${eventId}`);
  
  if (registrations.length === 0) {
    // Check if there are ANY registrations for this event (regardless of status)
    const allRegistrations = await EventRegistration.find({ event: eventId }).lean();
    console.log(`ℹ️ Total registrations (all statuses): ${allRegistrations.length}`);
    if (allRegistrations.length > 0) {
      console.log(`📋 Registration statuses:`, allRegistrations.map(r => r.status));
    }
    return [];
  }

  // Generate QR code for each visitor
  const visitorQRCodes = await Promise.all(
    registrations.map(async (registration) => {
      const visitor = registration.user;
      const visitorData = {
        registrationId: registration._id.toString(),
        eventId: eventId.toString(),
        userId: visitor._id.toString(),
        name: `${visitor.firstName} ${visitor.lastName}`,
        email: visitor.email,
        universityId: visitor.universityId || 'N/A',
        role: visitor.role,
        registeredAt: registration.createdAt
      };

      // Generate QR code containing visitor data as JSON
      const qrCodeDataUrl = await QRCode.toDataURL(JSON.stringify(visitorData), {
        errorCorrectionLevel: 'H',
        type: 'image/png',
        width: 250,
        margin: 1,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });

      return {
        registrationId: registration._id,
        qrCode: qrCodeDataUrl,
        visitor: {
          name: visitorData.name,
          email: visitor.email,
          universityId: visitor.universityId || 'N/A',
          role: visitor.role
        },
        registeredAt: registration.createdAt
      };
    })
  );

  return visitorQRCodes;
};

/**
 * Generate individual QR codes for attendees of a specific booth application
 * Each QR code verifies the attendee is authorized to enter university with their vendor
 * @param {string} applicationId - Booth Application ID
 * @returns {Promise<Array>} Array of QR code objects, one per attendee
 */
export const generateBoothAttendeesQRCodes = async (applicationId) => {
  console.log(`🔍 Searching for booth application: ${applicationId}`);
  
  // Find the specific booth application
  const application = await BoothApplication.findById(applicationId)
    .populate('vendor', 'CompanyName email firstName lastName')
    .populate('event', 'title name date startDate location')
    .lean();

  if (!application) {
    throw new Error('Booth application not found');
  }

  if (application.status !== 'approved') {
    console.log(`⚠️ Application ${applicationId} is not approved (status: ${application.status})`);
    return [];
  }

  const event = application.event;
  if (!event) {
    throw new Error('Event not found for this application');
  }

  const attendees = application.attendees || [];
  console.log(`📋 Application ${application._id}: ${attendees.length} attendees from ${application.vendor.CompanyName}`);
  
  if (attendees.length === 0) {
    console.log('ℹ️ No attendees in this application');
    return [];
  }

  // Generate individual QR codes for each attendee of THIS vendor only
  const qrCodesWithAttendees = [];
  
  for (const attendee of attendees) {
    // Create verification token by encoding the data
    const verificationData = {
      type: 'booth-attendee-entry',
      eventId: event._id.toString(),
      applicationId: application._id.toString(),
      vendorId: application.vendor._id?.toString() || application.vendor.toString(),
      attendeeName: attendee.name,
      attendeeEmail: attendee.email,
      timestamp: new Date().toISOString()
    };
    
    // Encode the data as base64 for the URL
    const token = Buffer.from(JSON.stringify(verificationData)).toString('base64');
    
    // Create URL that points to verification page
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const verificationUrl = `${baseUrl}/verify-entry?token=${token}`;

    // Generate individual QR code with the verification URL
    const qrCodeDataUrl = await QRCode.toDataURL(verificationUrl, {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      width: 300,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
    
    qrCodesWithAttendees.push({
      attendee: {
        name: attendee.name,
        email: attendee.email
      },
      vendor: {
        name: `${application.vendor.firstName || ''} ${application.vendor.lastName || ''}`.trim() || application.vendor.email,
        email: application.vendor.email,
        company: application.vendor.CompanyName || 'Vendor'
      },
      boothCode: application.boothCode || 'TBD',
      qrCode: qrCodeDataUrl
    });
  }
  
  console.log(`✅ Generated ${qrCodesWithAttendees.length} individual QR codes for vendor's attendees`);
  
  return qrCodesWithAttendees;
};




