import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { ROLES } from '../constants/roles.js';
import { sendEmail } from '../utils/mailer.js';

/**
 * Create a new notification
 * @param {Object} data - Notification data
 * @param {String} data.recipient - User ID of recipient
 * @param {String} data.type - Notification type
 * @param {String} data.message - Notification message
 * @param {String} [data.relatedEvent] - Related event ID (optional)
 * @param {String} [data.relatedUser] - Related user ID (optional)
 * @returns {Promise<Notification>}
 */
export const createNotification = async (data) => {
  const notification = new Notification(data);
  return await notification.save();
};

/**
 * Create notifications for all users with a specific role
 * @param {String} role - User role (e.g., ROLES.EVENT_OFFICE)
 * @param {Object} notificationData - Notification data (type, message, relatedEvent, relatedUser)
 * @returns {Promise<Array<Notification>>}
 */
export const createNotificationsForRole = async (role, notificationData) => {
  // Find all active users with the specified role
  const users = await User.find({ 
    role: role,
    status: 'Active',
    deletedAt: null 
  }).select('_id');

  if (users.length === 0) {
    console.warn(`No active users found with role: ${role}`);
    return [];
  }

  // Create notification for each user
  const notifications = await Promise.all(
    users.map(user => 
      createNotification({
        recipient: user._id,
        ...notificationData
      })
    )
  );

  return notifications;
};

/**
 * Get notifications for a specific user with pagination
 * @param {String} userId - User ID
 * @param {Object} options - Query options
 * @param {Number} [options.page=1] - Page number
 * @param {Number} [options.limit=20] - Items per page
 * @param {Boolean} [options.unreadOnly=false] - Return only unread notifications
 * @param {String} [options.type] - Filter by notification type
 * @returns {Promise<Object>} - { notifications, pagination }
 */
export const getUserNotifications = async (userId, options = {}) => {
  const { page = 1, limit = 20, unreadOnly = false, type } = options;
  const skip = (page - 1) * limit;

  const query = { recipient: userId, deletedAt: null };
  if (unreadOnly) {
    query.read = false;
  }
  if (type) {
    query.type = type;
  }

  const [notifications, total] = await Promise.all([
    Notification.find(query)
      .populate('relatedEvent', 'name type startDate')
      .populate('relatedUser', 'firstName lastName adminName CompanyName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(query)
  ]);

  return {
    notifications,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

/**
 * Get count of unread notifications for a user
 * @param {String} userId - User ID
 * @returns {Promise<Number>}
 */
export const getUnreadCount = async (userId) => {
  return await Notification.countDocuments({ 
    recipient: userId, 
    read: false,
    deletedAt: null 
  });
};

/**
 * Mark a notification as read
 * @param {String} notificationId - Notification ID
 * @param {String} userId - User ID (for authorization)
 * @returns {Promise<Notification>}
 */
export const markAsRead = async (notificationId, userId) => {
  const notification = await Notification.findOne({ 
    _id: notificationId, 
    recipient: userId,
    deletedAt: null 
  });

  if (!notification) {
    const error = new Error('Notification not found');
    error.statusCode = 404;
    throw error;
  }

  if (notification.read) {
    return notification; // Already read
  }

  notification.read = true;
  return await notification.save();
};

/**
 * Mark all notifications as read for a user
 * @param {String} userId - User ID
 * @returns {Promise<Object>} - { modifiedCount }
 */
export const markAllAsRead = async (userId) => {
  const result = await Notification.updateMany(
    { 
      recipient: userId, 
      read: false,
      deletedAt: null 
    },
    { 
      $set: { read: true } 
    }
  );

  return { modifiedCount: result.modifiedCount };
};

/**
 * Delete a notification (soft delete)
 * @param {String} notificationId - Notification ID
 * @param {String} userId - User ID (for authorization)
 * @returns {Promise<Notification>}
 */
export const deleteNotification = async (notificationId, userId) => {
  const notification = await Notification.findOne({ 
    _id: notificationId, 
    recipient: userId,
    deletedAt: null 
  });

  if (!notification) {
    const error = new Error('Notification not found');
    error.statusCode = 404;
    throw error;
  }

  return await notification.softDelete();
};

/**
 * Delete all notifications for a user (soft delete)
 * @param {String} userId - User ID
 * @returns {Promise<Object>} - { modifiedCount }
 */
export const deleteAllNotifications = async (userId) => {
  const result = await Notification.updateMany(
    { 
      recipient: userId,
      deletedAt: null 
    },
    { 
      $set: { deletedAt: new Date() } 
    }
  );

  return { modifiedCount: result.modifiedCount };
};

/**
 * Notify user that their wallet has been refunded
 * @param {String} userId - User ID to notify
 * @param {String} eventName - Name of the event
 * @param {Number} amount - Refund amount
 * @param {String} eventId - Event ID (optional, for linking)
 * @returns {Promise<Notification>}
 */
export const notifyUserOfWalletRefund = async (userId, eventName, amount, eventId = null) => {
  const message = `Your wallet has been refunded ${amount} EGP for "${eventName}"`;

  return await createNotification({
    recipient: userId,
    type: 'wallet_refund',
    message: message,
    relatedEvent: eventId
  });
};

/**
 * Notify user that they earned reward points
 * @param {String} userId - User ID to notify
 * @param {Number} points - Points awarded
 * @param {String} activityName - Activity name (e.g., "Yoga", "Court A")
 * @param {String} category - Category ('gym', 'court', 'event', 'workshop')
 * @returns {Promise<Notification>}
 */
export const notifyUserOfPointsAwarded = async (userId, points, activityName, category = 'gym') => {
  let message;
  if (category === 'gym') {
    message = `You've earned ${points} points for attending ${activityName}! Check your rewards.`;
  } else if (category === 'court') {
    message = `You've earned ${points} points for your court reservation at ${activityName}! Check your rewards.`;
  } else if (category === 'event') {
    message = `You've earned ${points} reward points for registering for trip: ${activityName}! Check your rewards.`;
  } else if (category === 'workshop') {
    message = `You've earned ${points} reward points for registering for workshop: ${activityName}! Check your rewards.`;
  } else if (category === 'ushering') {
    message = `You've earned ${points} reward points for applying to usher at ${activityName}! Check your rewards.`;
  } else {
    message = `You've earned ${points} points! Check your rewards.`;
  }

  return await createNotification({
    recipient: userId,
    type: 'points_awarded',
    message: message
  });
};

/**
 * Notify user about points deducted for cancellation
 * @param {String} userId - User ID to notify
 * @param {Number} points - Points deducted
 * @param {String} activityName - Activity name that was cancelled
 * @param {String} category - Category ('event', 'gym', 'court', 'trip')
 * @returns {Promise<Notification>}
 */
export const notifyUserOfPointsDeducted = async (userId, points, activityName, category = 'event') => {
  let message;
  if (category === 'gym') {
    message = `${points} points deducted for cancelling your gym session: ${activityName}`;
  } else if (category === 'court') {
    message = `${points} points deducted for cancelling your court reservation: ${activityName}`;
  } else if (category === 'trip') {
    message = `${points} reward points deducted for cancelling your trip: ${activityName}`;
  } else if (category === 'event') {
    message = `${points} points deducted for cancelling your registration: ${activityName}`;
  } else if (category === 'ushering') {
    message = `${points} reward points deducted for cancelling your ushering application: ${activityName}`;
  } else {
    message = `${points} points deducted for cancellation: ${activityName}`;
  }

  return await createNotification({
    recipient: userId,
    type: 'points_deducted',
    message: message
  });
};

/**
 * Notify EventOffice users about a new workshop submission
 * @param {Object} workshop - Workshop event object (populated with creator)
 * @returns {Promise<Array<Notification>>}
 */
export const notifyEventOfficeOfWorkshopSubmission = async (workshop) => {
  const creator = workshop.creator;
  const professorName = creator 
    ? `${creator.firstName || ''} ${creator.lastName || ''}`.trim() || 'A professor'
    : 'A professor';

  const message = `${professorName} submitted a workshop "${workshop.name}" for review`;

  return await createNotificationsForRole(ROLES.EVENT_OFFICE, {
    type: 'workshop_submission',
    message: message,
    relatedEvent: workshop._id,
    relatedUser: workshop.creator?._id || null
  });
};

/**
 * Notify professor that their workshop was published/approved
 * @param {Object} workshop - Workshop event object (populated with creator)
 * @returns {Promise<Notification>}
 */
export const notifyProfessorWorkshopPublished = async (workshop) => {
  if (!workshop.creator) {
    console.warn('Workshop has no creator to notify');
    return null;
  }

  const message = `Your workshop "${workshop.name}" has been approved and published`;

  return await createNotification({
    recipient: workshop.creator._id || workshop.creator,
    type: 'event_published',
    message: message,
    relatedEvent: workshop._id
  });
};

/**
 * Notify professor that their workshop was rejected
 * @param {Object} workshop - Workshop event object (populated with creator)
 * @param {String} reason - Rejection reason
 * @returns {Promise<Notification>}
 */
export const notifyProfessorWorkshopRejected = async (workshop, reason) => {
  if (!workshop.creator) {
    console.warn('Workshop has no creator to notify');
    return null;
  }

  const reasonText = reason ? `: ${reason}` : '';
  const message = `Your workshop "${workshop.name}" was rejected${reasonText}`;

  return await createNotification({
    recipient: workshop.creator._id || workshop.creator,
    type: 'workshop_rejected',
    message: message,
    relatedEvent: workshop._id
  });
};

/**
 * Notify professor that edits were requested for their workshop
 * @param {Object} workshop - Workshop event object (populated with creator)
 * @param {String} editRequests - Requested edits
 * @returns {Promise<Notification>}
 */
export const notifyProfessorWorkshopEditsRequested = async (workshop, editRequests) => {
  if (!workshop.creator) {
    console.warn('Workshop has no creator to notify');
    return null;
  }

  const message = `Edits requested for your workshop "${workshop.name}"${editRequests ? ': ' + editRequests : ''}`;

  return await createNotification({
    recipient: workshop.creator._id || workshop.creator,
    type: 'workshop_edits_requested',
    message: message,
    relatedEvent: workshop._id
  });
};

/**
 * Notify all eligible users about a new published event
 * @param {Object} event - Event object
 * @returns {Promise<Array<Notification>>}
 */
export const notifyUsersOfNewEvent = async (event) => {
  // Determine which roles should be notified based on event restrictions
  let eligibleRoles = [];
  
  if (!event.restrictedTo || event.restrictedTo.length === 0) {
    // Event is open to all - notify Student, Staff, TA, Professor, EventOffice
    eligibleRoles = [ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR, ROLES.EVENT_OFFICE];
  } else {
    // Event is restricted - only notify the specified roles
    eligibleRoles = event.restrictedTo;
  }

  // Find all active users with eligible roles
  const users = await User.find({
    role: { $in: eligibleRoles },
    status: 'Active',
    deletedAt: null
  }).select('_id');

  if (users.length === 0) {
    console.warn(`No active users found for roles: ${eligibleRoles.join(', ')}`);
    return [];
  }

  // Create event type specific message
  const eventType = event.type || 'Event';
  const message = `New ${eventType.toLowerCase()} "${event.name}" has been added`;

  // Create notification for each user
  const notifications = await Promise.all(
    users.map(user =>
      createNotification({
        recipient: user._id,
        type: 'event_published',
        message: message,
        relatedEvent: event._id
      })
    )
  );

  return notifications;
};

/**
 * Notify all eligible users (Student/Staff/TA/Professor) about a new loyalty program partner (Req 73)
 * @param {Object} loyaltyApplication - Loyalty program application object (populated with vendor)
 * @returns {Promise<Array<Notification>>}
 */
export const notifyUsersOfNewLoyaltyPartner = async (loyaltyApplication) => {
  // Notify Student, Staff, TA, Professor roles
  const eligibleRoles = [ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR];

  // Find all active users with eligible roles
  const users = await User.find({
    role: { $in: eligibleRoles },
    status: 'Active',
    deletedAt: null
  }).select('_id');

  if (users.length === 0) {
    console.warn('No active users found to notify about new loyalty partner');
    return [];
  }

  // Get vendor company name
  const vendorName = loyaltyApplication.vendor?.CompanyName || 
                     loyaltyApplication.vendor?.email || 
                     'A new vendor';

  const message = `New loyalty partner: ${vendorName} joined with ${loyaltyApplication.discountRate}% discount (Code: ${loyaltyApplication.promoCode})`;

  // Create notification for each user
  const notifications = await Promise.all(
    users.map(user =>
      createNotification({
        recipient: user._id,
        type: 'loyalty_partner_added',
        message: message,
        relatedUser: loyaltyApplication.vendor?._id || null
      })
    )
  );

  return notifications;
};

/**
 * Notify EventsOffice and Admin users about a new pending vendor booth application (Req 74)
 * @param {Object} boothApplication - Booth application object (populated with vendor and event)
 * @returns {Promise<Array<Notification>>}
 */
export const notifyEventOfficeOfVendorApplication = async (boothApplication) => {
  // Notify EventOffice and Admin roles
  const eligibleRoles = [ROLES.EVENT_OFFICE, ROLES.ADMIN];

  // Find all active users with eligible roles
  const users = await User.find({
    role: { $in: eligibleRoles },
    status: 'Active',
    deletedAt: null
  }).select('_id');

  if (users.length === 0) {
    console.warn('No EventsOffice/Admin users found to notify about vendor application');
    return [];
  }

  // Get vendor company name
  const vendorName = boothApplication.vendor?.CompanyName || 
                     boothApplication.vendor?.email || 
                     'A vendor';

  // Determine application type (bazaar or platform booth)
  const applicationType = boothApplication.event ? 'bazaar booth' : 'platform booth';
  const eventInfo = boothApplication.event 
    ? ` for "${boothApplication.event.name}"` 
    : '';

  const message = `New ${applicationType} application from ${vendorName}${eventInfo} is pending review`;

  // Create notification for each user
  const notifications = await Promise.all(
    users.map(user =>
      createNotification({
        recipient: user._id,
        type: 'vendor_application_pending',
        message: message,
        relatedEvent: boothApplication.event?._id || null,
        relatedUser: boothApplication.vendor?._id || null
      })
    )
  );

  return notifications;
};

/**
 * Notify vendor via email when their booth/bazaar application status changes (approved/rejected)
 * @param {Object} boothApplication - Booth application object (populated with vendor and event)
 * @param {String} status - 'approved' or 'rejected'
 * @returns {Promise<void>}
 */
export const notifyVendorApplicationStatusChange = async (boothApplication, status) => {
  // Ensure vendor is populated
  if (!boothApplication.vendor) {
    console.warn('Booth application has no vendor to notify');
    return;
  }

  const vendorEmail = boothApplication.vendor.email;
  const vendorName = boothApplication.vendor.CompanyName || boothApplication.vendor.email;
  
  if (!vendorEmail) {
    console.warn('Vendor has no email address');
    return;
  }

  // Determine application type and event info
  const applicationType = boothApplication.event ? 'bazaar booth' : 'platform booth';
  const eventName = boothApplication.event?.name || 'Platform Booth';
  const eventDate = boothApplication.event?.startDate 
    ? new Date(boothApplication.event.startDate).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })
    : 'TBD';

  // Create email subject and body based on status
  let subject, htmlBody;

  if (status === 'approved') {
    subject = `✅ Your ${applicationType} application has been approved!`;
    
    // Add payment info section if fee is set
    const paymentSection = boothApplication.participationFee > 0 ? `
      <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; margin: 20px 0; border-radius: 8px;">
        <h3 style="margin: 0 0 12px 0; color: #92400e; font-size: 16px; font-weight: 600;">💳 Payment Required</h3>
        <p style="margin: 0 0 8px 0; color: #78350f; font-size: 14px;">
          To confirm your booth, please pay the participation fee:
        </p>
        <p style="margin: 0; color: #78350f; font-size: 24px; font-weight: bold;">
          $${boothApplication.participationFee.toFixed(2)}
        </p>
        <p style="margin: 12px 0 0 0; color: #78350f; font-size: 14px;">
          Log in to your vendor dashboard to complete the payment using your wallet or card.
        </p>
      </div>
    ` : '';
    htmlBody = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .success-badge { background: #10b981; color: white; padding: 10px 20px; border-radius: 20px; display: inline-block; margin: 20px 0; font-weight: bold; }
          .details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea; }
          .detail-row { margin: 10px 0; }
          .label { font-weight: bold; color: #667eea; }
          .footer { text-align: center; color: #666; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Application Approved!</h1>
          </div>
          <div class="content">
            <p>Dear ${vendorName},</p>
            
            <div class="success-badge">✅ APPROVED</div>
            
            <p>Congratulations! Your ${applicationType} application has been <strong>approved</strong>.</p>
            
            ${paymentSection}
            
            <div class="details">
              <div class="detail-row">
                <span class="label">Event:</span> ${eventName}
              </div>
              <div class="detail-row">
                <span class="label">Date:</span> ${eventDate}
              </div>
              <div class="detail-row">
                <span class="label">Booth Size:</span> ${boothApplication.boothSize || 'Standard'}
              </div>
              ${boothApplication.boothCode ? `
              <div class="detail-row">
                <span class="label">Booth Code:</span> ${boothApplication.boothCode}
              </div>
              ` : ''}
            </div>
            
            <p>${boothApplication.participationFee > 0 ? 
              'After payment is confirmed, you will receive QR codes for your booth attendees.' : 
              'You can now proceed with your booth setup.'
            } Please log in to your vendor dashboard for more details and next steps.</p>
            
            <p>If you have any questions, please contact our Events Office team.</p>
            
            <p>Best regards,<br>
            <strong>Nazamly Events Team</strong></p>
          </div>
          <div class="footer">
            <p>This is an automated notification from Nazamly Event Management System</p>
          </div>
        </div>
      </body>
      </html>
    `;
  } else if (status === 'rejected') {
    subject = `❌ Your ${applicationType} application status update`;
    htmlBody = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .rejected-badge { background: #ef4444; color: white; padding: 10px 20px; border-radius: 20px; display: inline-block; margin: 20px 0; font-weight: bold; }
          .details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ef4444; }
          .detail-row { margin: 10px 0; }
          .label { font-weight: bold; color: #667eea; }
          .footer { text-align: center; color: #666; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Application Status Update</h1>
          </div>
          <div class="content">
            <p>Dear ${vendorName},</p>
            
            <div class="rejected-badge">❌ NOT APPROVED</div>
            
            <p>Thank you for your interest in participating. Unfortunately, your ${applicationType} application has not been approved at this time.</p>
            
            <div class="details">
              <div class="detail-row">
                <span class="label">Event:</span> ${eventName}
              </div>
              <div class="detail-row">
                <span class="label">Date:</span> ${eventDate}
              </div>
              <div class="detail-row">
                <span class="label">Booth Size:</span> ${boothApplication.boothSize || 'Standard'}
              </div>
            </div>
            
            <p>We encourage you to apply for other upcoming events. You can view available opportunities in your vendor dashboard.</p>
            
            <p>If you have questions about this decision, please contact our Events Office team.</p>
            
            <p>Best regards,<br>
            <strong>Nazamly Events Team</strong></p>
          </div>
          <div class="footer">
            <p>This is an automated notification from Nazamly Event Management System</p>
          </div>
        </div>
      </body>
      </html>
    `;
  } else {
    console.warn(`Unknown status: ${status}. Email not sent.`);
    return;
  }

  // Send email
  try {
    await sendEmail(vendorEmail, subject, htmlBody);
    console.log(`Email sent to vendor ${vendorEmail} for ${status} application`);
  } catch (error) {
    console.error(`Failed to send email to vendor ${vendorEmail}:`, error);
    // Don't throw - application status was already changed successfully
  }
};

/**
 * Send visitor QR codes to vendor via email (placeholder for Bazaar/Booth events)
 * Note: Bazaars don't have pre-registered visitors, so this may need different implementation
 * @param {Object} boothApplication - Booth application document (populated with vendor and event)
 * @param {Array} visitorQRCodes - Array of visitor QR codes
 */
export const sendVisitorQRCodesToVendor = async (boothApplication, visitorQRCodes) => {
  const vendorEmail = boothApplication.vendor?.email;
  const companyName = boothApplication.vendor?.CompanyName || 'Vendor';
  const eventName = boothApplication.event?.name || 'Event';
  const eventLocation = boothApplication.event?.location || 'TBD';
  const eventDate = boothApplication.event?.startDate
    ? new Date(boothApplication.event.startDate).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    : 'TBD';

  if (!vendorEmail) {
    throw new Error('Vendor email not found');
  }

  const subject = `University Entry QR Codes for ${eventName}`;

  // Check if we have array of individual QR codes
  if (!visitorQRCodes || !Array.isArray(visitorQRCodes) || visitorQRCodes.length === 0) {
    console.log('No QR codes to send');
    return;
  }

  console.log(`📧 Preparing email with ${visitorQRCodes.length} individual QR codes`);
  
  // Create CID attachments for each attendee's QR code
  const attachments = visitorQRCodes.map((item, index) => {
    const base64Data = item.qrCode.replace(/^data:image\/png;base64,/, '');
    return {
      filename: `qr-${item.attendee.name.replace(/\s+/g, '-')}.png`,
      content: base64Data,
      encoding: 'base64',
      cid: `qr${index}@nazamly`
    };
  });

  // Generate individual QR code sections HTML
  const qrCodeSectionsHtml = visitorQRCodes
    .map(
      (item, index) => `
      <div style="margin-bottom: 30px; padding: 20px; border: 2px solid #e5e7eb; border-radius: 8px; background-color: #f9fafb;">
        <h3 style="margin: 0 0 16px 0; color: #7c3aed; font-size: 18px; font-weight: 600;">Attendee ${index + 1}: ${item.attendee.name}</h3>
        <div style="display: flex; align-items: flex-start; gap: 20px;">
          <div style="text-align: center; flex-shrink: 0;">
            <img src="cid:qr${index}@nazamly" alt="QR Code for ${item.attendee.name}" style="width: 200px; height: 200px; border: 2px solid #7c3aed; border-radius: 4px; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);" />
            <p style="margin: 8px 0 0 0; font-size: 12px; color: #6b7280;">Scan to verify entry</p>
          </div>
          <div style="flex: 1;">
            <table style="width: 100%; font-size: 14px;">
              <tr>
                <td style="padding: 6px 0; color: #6b7280; font-weight: 500; width: 120px;">Name:</td>
                <td style="padding: 6px 0; color: #111827; font-weight: 600;">${item.attendee.name}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #6b7280; font-weight: 500;">Email:</td>
                <td style="padding: 6px 0; color: #111827;">${item.attendee.email}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #6b7280; font-weight: 500;">Company:</td>
                <td style="padding: 6px 0; color: #111827;">${item.vendor.company}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #6b7280; font-weight: 500;">Booth Code:</td>
                <td style="padding: 6px 0; color: #111827;">${item.boothCode}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #6b7280; font-weight: 500;">Vendor:</td>
                <td style="padding: 6px 0; color: #111827;">${item.vendor.name}</td>
              </tr>
            </table>
          </div>
        </div>
      </div>
    `
    )
    .join('');

  const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>University Entry QR Codes</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f3f4f6;">
      <div style="max-width: 800px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); overflow: hidden;">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 32px; text-align: center;">
            <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">🎫 University Entry QR Codes</h1>
            <p style="margin: 8px 0 0 0; color: #e0e7ff; font-size: 16px;">For Your Booth Attendees</p>
          </div>

          <!-- Content -->
          <div style="padding: 32px;">
            <div style="background-color: #f9fafb; border-left: 4px solid #667eea; padding: 16px; margin-bottom: 24px; border-radius: 4px;">
              <p style="margin: 0; color: #374151; font-size: 15px; line-height: 1.6;">
                <strong style="color: #111827;">Dear ${companyName},</strong><br/><br/>
                Your booth application for <strong>${eventName}</strong> has been approved!<br/>
                Below are the individual QR codes for each of your booth attendees to enter the university.
              </p>
            </div>

            <!-- Event Details -->
            <div style="background-color: #fef3c7; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
              <h3 style="margin: 0 0 12px 0; color: #92400e; font-size: 16px; font-weight: 600;">📅 Event Details</h3>
              <table style="width: 100%; font-size: 14px;">
                <tr>
                  <td style="padding: 4px 0; color: #92400e; font-weight: 500; width: 120px;">Event:</td>
                  <td style="padding: 4px 0; color: #78350f;">${eventName}</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0; color: #92400e; font-weight: 500;">Date:</td>
                  <td style="padding: 4px 0; color: #78350f;">${eventDate}</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0; color: #92400e; font-weight: 500;">Location:</td>
                  <td style="padding: 4px 0; color: #78350f;">${eventLocation}</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0; color: #92400e; font-weight: 500;">Total Attendees:</td>
                  <td style="padding: 4px 0; color: #78350f; font-weight: 600;">${visitorQRCodes.length}</td>
                </tr>
              </table>
            </div>

            <!-- Individual QR Codes -->
            <h2 style="margin: 24px 0 16px 0; color: #111827; font-size: 20px; font-weight: 600;">Individual Entry QR Codes</h2>
            ${qrCodeSectionsHtml}

            <!-- Usage Instructions -->
            <div style="background-color: #eff6ff; border-radius: 8px; padding: 20px; margin-top: 24px;">
              <h3 style="margin: 0 0 12px 0; color: #1e40af; font-size: 16px; font-weight: 600;">🔐 Important Instructions</h3>
              <ul style="margin: 0; padding-left: 20px; color: #1e3a8a; font-size: 14px; line-height: 1.8;">
                <li><strong>Each attendee must present their individual QR code</strong> at university entrance</li>
                <li>The QR code verifies the attendee is <strong>authorized to enter with your vendor booth</strong></li>
                <li>Security will scan the QR code to verify: attendee identity, vendor authorization, and event details</li>
                <li><strong>Please forward each attendee their respective QR code</strong> before the event day</li>
                <li>Attendees can show the QR code on their phone or print it</li>
                <li>Keep this email for reference on the event day</li>
              </ul>
            </div>

            <!-- Footer Note -->
            <div style="margin-top: 24px; padding-top: 24px; border-top: 1px solid #e5e7eb; text-align: center;">
              <p style="margin: 0; color: #6b7280; font-size: 14px;">
                If you have any questions, please contact the Events Office.
              </p>
            </div>
          </div>
        </div>

        <!-- Email Footer -->
        <div style="text-align: center; padding: 20px; color: #9ca3af; font-size: 12px;">
          <p style="margin: 0;">This is an automated message from GUC Events Platform</p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    console.log(`📧 Sending email with ${attachments.length} individual QR code attachment(s)`);
    
    await sendEmail(vendorEmail, subject, htmlBody, attachments);
    console.log(`✅ Sent ${visitorQRCodes.length} individual QR codes to vendor ${vendorEmail}`);
  } catch (error) {
    console.error(`❌ Failed to send booth attendee QR codes to vendor ${vendorEmail}:`, error);
    throw error;
  }
};

/**
 * Send event reminder notifications
 * Finds events starting soon and notifies all registered users
 * @param {Number} hoursBeforeEvent - How many hours before the event (24 or 1)
 * @returns {Promise<Number>} - Number of notifications created
 */
export const sendEventReminders = async (hoursBeforeEvent) => {
  try {
    const now = new Date();
    
    // Calculate the exact target time range for reminders
    // For 24h: events starting between 23h45m and 24h15m from now
    // For 1h: events starting between 55min and 1h5m from now
    const hoursInMs = hoursBeforeEvent * 60 * 60 * 1000;
    const windowMinutes = hoursBeforeEvent === 24 ? 15 : 5; // Tight window to prevent duplicates
    
    const windowStart = new Date(now.getTime() + hoursInMs - windowMinutes * 60 * 1000);
    const windowEnd = new Date(now.getTime() + hoursInMs + windowMinutes * 60 * 1000);

    // Import models
    const Event = (await import('../models/Event.js')).default;
    const EventRegistration = (await import('../models/EventRegistration.js')).default;

    // Find events starting in the target time window that haven't had reminders sent yet
    const events = await Event.find({
      startDate: { $gte: windowStart, $lte: windowEnd },
      status: 'Published',
      deletedAt: null,
      archived: false
    }).select('_id name startDate location type');

    console.log(`📅 Checking ${hoursBeforeEvent}h reminders: Found ${events.length} events between ${windowStart.toLocaleString()} and ${windowEnd.toLocaleString()}`);

    if (events.length === 0) {
      return 0;
    }

    let totalNotifications = 0;

    // Determine which reminder field to check/update
    const reminderField = hoursBeforeEvent === 24 ? 'reminder24hSent' : 'reminder1hSent';
    const reminderTimeField = hoursBeforeEvent === 24 ? 'reminder24hSentAt' : 'reminder1hSentAt';

    // Import Notification model to check existing notifications
    const Notification = (await import('../models/Notification.js')).default;

    // For each event, find registered users who haven't received this reminder yet
    for (const event of events) {
      // Find registrations that haven't received this specific reminder yet
      const registrations = await EventRegistration.find({
        event: event._id,
        status: 'Registered',
        [reminderField]: { $ne: true } // Only get registrations where reminder hasn't been sent
      }).populate('user', '_id firstName lastName email role');

      if (registrations.length === 0) {
        console.log(`  ℹ️  No pending reminders for event: ${event.name}`);
        continue;
      }

      // Double-check: filter out users who already have a reminder notification for this event
      // This prevents duplicates if the flag update failed previously
      const userIds = registrations.map(r => r.user._id);
      const existingReminders = await Notification.find({
        recipient: { $in: userIds },
        relatedEvent: event._id,
        type: 'event_reminder',
        deletedAt: null
      }).distinct('recipient');

      const filteredRegistrations = registrations.filter(
        r => !existingReminders.some(recipientId => recipientId.toString() === r.user._id.toString())
      );

      if (filteredRegistrations.length === 0) {
        console.log(`  ℹ️  All users already have reminders for: ${event.name}`);
        continue;
      }

      // Format event start time
      const eventTime = event.startDate.toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      // Create reminder message based on timing
      const timeText = hoursBeforeEvent === 24 ? 'tomorrow' : 'in 1 hour';
      const message = `Reminder: "${event.name}" starts ${timeText} on ${eventTime} at ${event.location || 'TBD'}`;

      // FIRST: Mark reminders as sent for all these registrations (before creating notifications)
      await EventRegistration.updateMany(
        {
          _id: { $in: filteredRegistrations.map(r => r._id) }
        },
        {
          $set: {
            [reminderField]: true,
            [reminderTimeField]: new Date()
          }
        }
      );

      // THEN: Batch create notifications for all registered users
      const notifications = await Promise.all(
        filteredRegistrations.map(registration =>
          createNotification({
            recipient: registration.user._id,
            type: 'event_reminder',
            message: message,
            relatedEvent: event._id
          })
        )
      );

      totalNotifications += notifications.length;
      console.log(`  ✅ Sent ${notifications.length} ${hoursBeforeEvent}h reminders for: ${event.name}`);
    }

    console.log(`✨ Total ${hoursBeforeEvent}h reminders sent: ${totalNotifications}`);
    return totalNotifications;

  } catch (error) {
    console.error(`❌ Error sending ${hoursBeforeEvent}h event reminders:`, error);
    throw error;
  }
};

/**
 * Notify Event Office users when a student cancels their ushering application
 * @param {Object} usheringForm - Ushering form object (populated with event)
 * @param {Object} studentData - Student data from the application
 * @returns {Promise<Array<Notification>>}
 */
export const notifyEventOfficeOfApplicationCancellation = async (usheringForm, studentData) => {
  const eventName = usheringForm.event?.name || 'an event';
  const studentName = `${studentData.firstName} ${studentData.lastName}`;
  const teamName = studentData.selectedTeam || 'a team';

  const message = `${studentName} cancelled their ushering application for "${eventName}" (Team: ${teamName})`;

  return await createNotificationsForRole(ROLES.EVENT_OFFICE, {
    type: 'ushering_cancellation',
    message: message,
    relatedEvent: usheringForm.event?._id || null
  });
};

/**
 * Notify Event Office users when an ushering form reaches capacity and auto-closes
 * @param {Object} usheringForm - Ushering form object (populated with event)
 * @returns {Promise<Array<Notification>>}
 */
export const notifyEventOfficeOfCapacityReached = async (usheringForm) => {
  const eventName = usheringForm.event?.name || 'an event';

  const message = `Ushering form for "${eventName}" has reached maximum capacity (${usheringForm.neededUshersNumber} ushers) and signups have been automatically closed`;

  return await createNotificationsForRole(ROLES.EVENT_OFFICE, {
    type: 'ushering_capacity_reached',
    message: message,
    relatedEvent: usheringForm.event?._id || null
  });
};

/**
 * Notify students when their ushering form is deleted by Event Office
 * @param {String} eventName - Name of the event
 * @param {Array} studentIds - Array of student user IDs
 * @returns {Promise<Array<Notification>>}
 */
export const notifyStudentsOfUsheringFormDeletion = async (eventName, studentIds) => {
  if (!studentIds || studentIds.length === 0) {
    return [];
  }

  const message = `The ushering form for "${eventName}" has been removed. Your application is no longer active.`;

  // Create notification for each student
  const notifications = await Promise.all(
    studentIds.map(studentId =>
      createNotification({
        recipient: studentId,
        type: 'ushering_form_deleted',
        message: message
      })
    )
  );

  return notifications;
};
