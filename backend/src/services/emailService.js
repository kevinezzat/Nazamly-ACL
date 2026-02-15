import { sendEmail } from '../utils/mailer.js'; // Adjust path to your sendEmail utility

/**
 * Constructs the verification URL.
 * @param {string} rawToken - The plain-text token.
 * @returns {string} The full verification URL.
 */
const getVerifyUrl = (rawToken) => {
  // Ensure API_URL is loaded from .env
  const apiUrl = process.env.API_URL || 'http://localhost:3000';
  return `${apiUrl}/api/auth/verify-email?token=${rawToken}`;
};

/**
 * Generates the subject and HTML content for a verification email.
 * @param {object} options
 * @param {'ADMIN_APPROVAL' | 'NEW_REGISTRATION'} options.templateType - The type of email to send.
 * @param {string} options.firstName - The user's first name.
 * @param {string} options.verifyUrl - The full verification URL.
 * @returns {{subject: string, html: string}}
 */
const getVerificationEmailTemplate = ({ templateType, firstName, verifyUrl }) => {
  const year = new Date().getFullYear();
  let subject = '';
  let html = '';

  // Common head, header, and footer
  const head = `
    <head>
      <meta charset="UTF-M-^8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
        body {
          font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          background-color: #f6f7fb;
          margin: 0;
          padding: 0;
        }
      </style>
    </head>
  `;

  const header = `
    <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; box-shadow: 0 6px 20px rgba(15,23,36,0.08);">
      <div style="padding:20px 28px; border-bottom:1px solid rgba(15,23,36,0.04); display:flex; align-items:center; gap:12px;">
        <div style="width:44px; height:44px; border-radius:8px; background:linear-gradient(135deg,#4F4CEE 0%,#7B6BFF 100%); display:flex; align-items:center; justify-content:center; color:white; font-weight:700; font-size:18px;">
          N
        </div>
        <div>
          <div style="font-size:16px; font-weight:700; color:#0f1724;">Nazamly</div>
          <div style="font-size:12px; color:#6b7280;">Event management platform</div>
        </div>
      </div>
  `;

  const footer = `
      <div style="padding:18px 28px; background:#fbfbff; display:flex; justify-content:space-between; align-items:center; gap:12px; font-size:13px; color:#9ca3af;">
        <div>© ${year} Nazamly</div>
        <div style="text-align:right">Need help? <a href="mailto:support@nazamly.example" style="color:#4F4CEE; text-decoration:none;">support@nazamly.example</a></div>
      </div>
    </div>
  `;

  // --- Template-specific content ---
  switch (templateType) {
    case 'ADMIN_APPROVAL':
      subject = 'Your Nazamly account has been approved';
      html = `
        <span style="display:none;opacity:0;height:0;width:0;overflow:hidden;">Your Nazamly account was approved — confirm your email to get started.</span>
        <div style="padding:28px;">
          <h2 style="margin:0 0 10px 0; color:#0f1724; font-size:20px;">Hi ${firstName || 'there'},</h2>
          <p style="margin:0 0 18px 0; color:#374151; font-size:15px; line-height:1.5;">
            Good news — your account has been approved by our admin team. To finish setting up your account and sign in, please verify your email by clicking the button below.
          </p>
          <div style="text-align:center; margin:26px 0;">
            <a href="${verifyUrl}"
               style="background:linear-gradient(90deg,#4F4CEE 0%,#7B6BFF 100%); color:#fff; padding:12px 26px; text-decoration:none; border-radius:10px; display:inline-block; font-weight:600; font-size:15px;">
              Verify my account
            </a>
          </div>
          <p style="margin:0 0 6px 0; color:#6b7280; font-size:13px;">This verification link will expire in 48 hours for your security.</p>
          <hr style="border:none; border-top:1px solid rgba(15,23,36,0.04); margin:18px 0;" />
          <p style="margin:0; color:#6b7280; font-size:13px;">If you didn't request this or believe this was sent in error, you can safely ignore this email.</p>
        </div>
      `;
      break;

    case 'NEW_REGISTRATION':
      subject = 'Welcome to Nazamly! Please verify your email';
      html = `
        <span style="display:none;opacity:0;height:0;width:0;overflow:hidden;">Welcome to Nazamly! Just one more step to get started.</span>
        <div style="padding:28px;">
          <h2 style="margin:0 0 10px 0; color:#0f1724; font-size:20px;">Hi ${firstName || 'there'},</h2>
          <p style="margin:0 0 18px 0; color:#374151; font-size:15px; line-height:1.5;">
            Welcome to Nazamly! To get started and sign in, please verify your email by clicking the button below.
          </p>
          <div style="text-align:center; margin:26px 0;">
            <a href="${verifyUrl}"
               style="background:linear-gradient(90deg,#4F4CEE 0%,#7B6BFF 100%); color:#fff; padding:12px 26px; text-decoration:none; border-radius:10px; display:inline-block; font-weight:600; font-size:15px;">
              Verify my email
            </a>
          </div>
          <p style="margin:0 0 6px 0; color:#6b7280; font-size:13px;">This verification link will expire in 48 hours for your security.</p>
          <hr style="border:none; border-top:1px solid rgba(15,23,36,0.04); margin:18px 0;" />
          <p style="margin:0; color:#6b7280; font-size:13px;">If you didn't sign up for Nazamly, you can safely ignore this email.</p>
        </div>
      `;
      break;

    default:
      throw new Error(`Invalid email template type: ${templateType}`);
  }

  // Assemble the full HTML
  const fullHtml = `
    <!DOCTYPE html>
    <html lang="en">
    ${head}
    <body>
      <div style="font-family: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color:#f6f7fb; padding:40px 16px;">
        ${header}
        ${html}
        ${footer}
      </div>
    </body>
    </html>
  `;

  return { subject, html: fullHtml };
};


/**
 * Sends an account verification email.
 * This function handles template selection and sending.
 * @param {object} options
 * @param {string} options.to - The recipient's email address.
 * @param {string} options.firstName - The recipient's first name.
 * @param {string} options.rawToken - The plain-text token (not hashed).
 * @param {'ADMIN_APPROVAL' | 'NEW_REGISTRATION'} options.templateType - The template to use.
 */
export const sendAccountVerificationEmail = async ({ to, firstName, rawToken, templateType }) => {
  try {
    const verifyUrl = getVerifyUrl(rawToken);

    const { subject, html } = getVerificationEmailTemplate({
      templateType,
      firstName,
      verifyUrl,
    });

    // Await the sendEmail utility
    await sendEmail(to, subject, html);

  } catch (error) {
    console.error(`Failed to send ${templateType} email to ${to}:`, error);
    // Re-throw the error so the controller can handle it (e.g., rollback DB)
    throw new Error('Email sending failed.');
  }
};

/**
 * Generates the subject and HTML content for a gym notification email.
 * @param {object} options
 * @param {'SESSION_CANCELLED' | 'SESSION_UPDATED'} options.templateType - The type of email to send.
 * @param {string} options.firstName - The user's first name.
 * @param {object} options.session - The gym session details.
 * @param {object} [options.changes] - Object containing old and new values for updated fields.
 * @returns {{subject: string, html: string}}
 */
const getGymNotificationEmailTemplate = ({ templateType, firstName, session, changes = {} }) => {
  const year = new Date().getFullYear();
  let subject = '';
  let html = '';

  // Common head, header, and footer
  const head = `
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
        body {
          font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          background-color: #f6f7fb;
          margin: 0;
          padding: 0;
        }
      </style>
    </head>
  `;

  const header = `
    <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; box-shadow: 0 6px 20px rgba(15,23,36,0.08);">
      <div style="padding:20px 28px; border-bottom:1px solid rgba(15,23,36,0.04); display:flex; align-items:center; gap:12px;">
        <div style="width:44px; height:44px; border-radius:8px; background:linear-gradient(135deg,#4F4CEE 0%,#7B6BFF 100%); display:flex; align-items:center; justify-content:center; color:white; font-weight:700; font-size:18px;">
          N
        </div>
        <div>
          <div style="font-size:16px; font-weight:700; color:#0f1724;">Nazamly</div>
          <div style="font-size:12px; color:#6b7280;">Event management platform</div>
        </div>
      </div>
  `;

  const footer = `
      <div style="padding:18px 28px; background:#fbfbff; display:flex; justify-content:space-between; align-items:center; gap:12px; font-size:13px; color:#9ca3af;">
        <div>© ${year} Nazamly</div>
        <div style="text-align:right">Need help? <a href="mailto:support@nazamly.example" style="color:#4F4CEE; text-decoration:none;">support@nazamly.example</a></div>
      </div>
    </div>
  `;

  // Format date and time helper
  const formatDateTime = (date) => {
    const d = new Date(date);
    return d.toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Format time only
  const formatTime = (date) => {
    const d = new Date(date);
    return d.toLocaleString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // --- Template-specific content ---
  switch (templateType) {
    case 'SESSION_CANCELLED':
      subject = 'Gym Session Cancelled - Nazamly';
      html = `
        <span style="display:none;opacity:0;height:0;width:0;overflow:hidden;">Your registered gym session has been cancelled.</span>
        <div style="padding:28px;">
          <h2 style="margin:0 0 10px 0; color:#0f1724; font-size:20px;">Hi ${firstName || 'there'},</h2>
          <p style="margin:0 0 18px 0; color:#374151; font-size:15px; line-height:1.5;">
            We're writing to inform you that the gym session you registered for has been cancelled.
          </p>
          <div style="background:#fef2f2; border-left:4px solid #ef4444; padding:16px; border-radius:8px; margin:20px 0;">
            <div style="font-weight:600; color:#991b1b; margin-bottom:8px;">Cancelled Session Details</div>
            <div style="color:#7f1d1d; font-size:14px; line-height:1.6;">
              <strong>Type:</strong> ${session.type}<br>
              <strong>Date & Time:</strong> ${formatDateTime(session.date)}<br>
              <strong>Duration:</strong> ${session.durationMinutes} minutes
            </div>
          </div>
          <p style="margin:18px 0 0 0; color:#374151; font-size:15px; line-height:1.5;">
            We apologize for any inconvenience. Please check our gym schedule for other available sessions.
          </p>
          <hr style="border:none; border-top:1px solid rgba(15,23,36,0.04); margin:18px 0;" />
          <p style="margin:0; color:#6b7280; font-size:13px;">If you have any questions, please contact our support team.</p>
        </div>
      `;
      break;

    case 'SESSION_UPDATED':
      subject = 'Gym Session Updated - Nazamly';
      
      // Build changes list
      let changesHtml = '';
      if (changes.date) {
        changesHtml += `<div style="margin-bottom:12px;">
          <strong>Date & Time:</strong><br>
          <span style="color:#dc2626;">Old: ${formatDateTime(changes.date.old)}</span><br>
          <span style="color:#16a34a;">New: ${formatDateTime(changes.date.new)}</span>
        </div>`;
      }
      if (changes.durationMinutes) {
        changesHtml += `<div style="margin-bottom:12px;">
          <strong>Duration:</strong><br>
          <span style="color:#dc2626;">Old: ${changes.durationMinutes.old} minutes</span><br>
          <span style="color:#16a34a;">New: ${changes.durationMinutes.new} minutes</span>
        </div>`;
      }
      if (changes.type) {
        changesHtml += `<div style="margin-bottom:12px;">
          <strong>Session Type:</strong><br>
          <span style="color:#dc2626;">Old: ${changes.type.old}</span><br>
          <span style="color:#16a34a;">New: ${changes.type.new}</span>
        </div>`;
      }
      
      html = `
        <span style="display:none;opacity:0;height:0;width:0;overflow:hidden;">Your registered gym session has been updated.</span>
        <div style="padding:28px;">
          <h2 style="margin:0 0 10px 0; color:#0f1724; font-size:20px;">Hi ${firstName || 'there'},</h2>
          <p style="margin:0 0 18px 0; color:#374151; font-size:15px; line-height:1.5;">
            The gym session you registered for has been updated. Please review the changes below:
          </p>
          <div style="background:#fef3c7; border-left:4px solid #f59e0b; padding:16px; border-radius:8px; margin:20px 0;">
            <div style="font-weight:600; color:#92400e; margin-bottom:12px;">Updated Session Details</div>
            <div style="color:#78350f; font-size:14px; line-height:1.6;">
              ${changesHtml}
            </div>
          </div>
          <div style="background:#f0f9ff; border-left:4px solid #3b82f6; padding:16px; border-radius:8px; margin:20px 0;">
            <div style="font-weight:600; color:#1e3a8a; margin-bottom:8px;">Current Session Details</div>
            <div style="color:#1e40af; font-size:14px; line-height:1.6;">
              <strong>Type:</strong> ${session.type}<br>
              <strong>Date & Time:</strong> ${formatDateTime(session.date)}<br>
              <strong>Duration:</strong> ${session.durationMinutes} minutes
            </div>
          </div>
          <p style="margin:18px 0 0 0; color:#374151; font-size:15px; line-height:1.5;">
            Your registration is still active. If you can no longer attend, please cancel your registration.
          </p>
          <hr style="border:none; border-top:1px solid rgba(15,23,36,0.04); margin:18px 0;" />
          <p style="margin:0; color:#6b7280; font-size:13px;">If you have any questions, please contact our support team.</p>
        </div>
      `;
      break;

    default:
      throw new Error(`Invalid gym notification template type: ${templateType}`);
  }

  // Assemble the full HTML
  const fullHtml = `
    <!DOCTYPE html>
    <html lang="en">
    ${head}
    <body>
      <div style="font-family: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color:#f6f7fb; padding:40px 16px;">
        ${header}
        ${html}
        ${footer}
      </div>
    </body>
    </html>
  `;

  return { subject, html: fullHtml };
};

/**
 * Sends a gym session notification email.
 * @param {object} options
 * @param {string} options.to - The recipient's email address.
 * @param {string} options.firstName - The recipient's first name.
 * @param {object} options.session - The gym session details.
 * @param {'SESSION_CANCELLED' | 'SESSION_UPDATED'} options.templateType - The template to use.
 * @param {object} [options.changes] - Object containing old and new values for updated fields.
 */
export const sendGymNotificationEmail = async ({ to, firstName, session, templateType, changes = {} }) => {
  try {
    const { subject, html } = getGymNotificationEmailTemplate({
      templateType,
      firstName,
      session,
      changes
    });

    // Await the sendEmail utility
    await sendEmail(to, subject, html);

  } catch (error) {
    console.error(`Failed to send ${templateType} email to ${to}:`, error);
    // Don't throw - we don't want email failures to break the operation
    // Just log the error
  }
};

/**
 * Generates the subject and HTML content for a payment receipt email.
 * @param {object} options
 * @param {string} options.firstName - The user's first name.
 * @param {object} options.event - The event details.
 * @param {object} options.payment - The payment details.
 * @param {string} options.registrationId - The registration ID.
 * @returns {{subject: string, html: string}}
 */
const getPaymentReceiptEmailTemplate = ({ firstName, event, payment, registrationId }) => {
  const year = new Date().getFullYear();
  
  const head = `
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
        body {
          font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          background-color: #f6f7fb;
          margin: 0;
          padding: 0;
        }
      </style>
    </head>
  `;

  const header = `
    <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; box-shadow: 0 6px 20px rgba(15,23,36,0.08);">
      <div style="padding:20px 28px; border-bottom:1px solid rgba(15,23,36,0.04); display:flex; align-items:center; gap:12px;">
        <div style="width:44px; height:44px; border-radius:8px; background:linear-gradient(135deg,#4F4CEE 0%,#7B6BFF 100%); display:flex; align-items:center; justify-content:center; color:white; font-weight:700; font-size:18px;">
          N
        </div>
        <div>
          <div style="font-size:16px; font-weight:700; color:#0f1724;">Nazamly</div>
          <div style="font-size:12px; color:#6b7280;">Event management platform</div>
        </div>
      </div>
  `;

  const footer = `
      <div style="padding:18px 28px; background:#fbfbff; display:flex; justify-content:space-between; align-items:center; gap:12px; font-size:13px; color:#9ca3af;">
        <div>© ${year} Nazamly</div>
        <div style="text-align:right">Need help? <a href="mailto:support@nazamly.example" style="color:#4F4CEE; text-decoration:none;">support@nazamly.example</a></div>
      </div>
    </div>
  `;

  const formatDateTime = (date) => {
    const d = new Date(date);
    return d.toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (date) => {
    const d = new Date(date);
    return d.toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const subject = `Payment Receipt - ${event.name}`;
  
  const html = `
    <span style="display:none;opacity:0;height:0;width:0;overflow:hidden;">Payment receipt for ${event.name} - Nazamly</span>
    <div style="padding:28px;">
      <div style="background:#10b981; color:white; padding:16px; border-radius:8px; text-align:center; margin-bottom:24px;">
        <div style="font-size:32px; margin-bottom:8px;">✓</div>
        <div style="font-size:18px; font-weight:600;">Payment Successful</div>
      </div>
      
      <h2 style="margin:0 0 10px 0; color:#0f1724; font-size:20px;">Hi ${firstName || 'there'},</h2>
      <p style="margin:0 0 18px 0; color:#374151; font-size:15px; line-height:1.5;">
        Thank you for your payment! Your registration for <strong>${event.name}</strong> has been confirmed.
      </p>
      
      <div style="background:#f0f9ff; border-left:4px solid #3b82f6; padding:20px; border-radius:8px; margin:24px 0;">
        <div style="font-weight:600; color:#1e3a8a; margin-bottom:16px; font-size:16px;">Event Details</div>
        <div style="color:#1e40af; font-size:14px; line-height:1.8;">
          <div style="margin-bottom:8px;"><strong>Event Name:</strong> ${event.name}</div>
          <div style="margin-bottom:8px;"><strong>Event Type:</strong> ${event.type}</div>
          ${event.startDate ? `<div style="margin-bottom:8px;"><strong>Date:</strong> ${formatDate(event.startDate)}</div>` : ''}
          ${event.location ? `<div style="margin-bottom:8px;"><strong>Location:</strong> ${event.location}</div>` : ''}
        </div>
      </div>
      
      <div style="background:#fefce8; border-left:4px solid #eab308; padding:20px; border-radius:8px; margin:24px 0;">
        <div style="font-weight:600; color:#854d0e; margin-bottom:16px; font-size:16px;">Payment Details</div>
        <div style="color:#713f12; font-size:14px; line-height:1.8;">
          <div style="margin-bottom:8px;"><strong>Amount Paid:</strong> <span style="font-size:18px; font-weight:700; color:#854d0e;">${payment.amount} EGP</span></div>
          <div style="margin-bottom:8px;"><strong>Payment Method:</strong> ${payment.method}</div>
          <div style="margin-bottom:8px;"><strong>Payment Date:</strong> ${formatDateTime(payment.paidAt)}</div>
          <div style="margin-bottom:8px;"><strong>Transaction ID:</strong> <span style="font-family:monospace; font-size:12px;">${payment.transactionId || registrationId}</span></div>
          <div><strong>Registration ID:</strong> <span style="font-family:monospace; font-size:12px;">${registrationId}</span></div>
        </div>
      </div>
      
      <div style="background:#f0fdf4; border:1px solid #86efac; padding:16px; border-radius:8px; margin:24px 0;">
        <div style="color:#15803d; font-size:14px; line-height:1.6;">
          <strong>Important:</strong> Please save this email as your payment receipt. You may need to present this confirmation at the event.
        </div>
      </div>
      
      <p style="margin:18px 0 0 0; color:#374151; font-size:15px; line-height:1.5;">
        We look forward to seeing you at the event! If you have any questions, please don't hesitate to contact us.
      </p>
      
      <hr style="border:none; border-top:1px solid rgba(15,23,36,0.04); margin:24px 0;" />
      
      <div style="background:#fef2f2; border-left:4px solid #ef4444; padding:16px; border-radius:8px; margin:20px 0;">
        <div style="font-weight:600; color:#991b1b; margin-bottom:8px;">Cancellation Policy</div>
        <div style="color:#7f1d1d; font-size:13px; line-height:1.6;">
          Cancellations must be made at least 14 days before the event to receive a full refund to your wallet. Cancellations made less than 14 days before the event are not eligible for a refund.
        </div>
      </div>
      
      <p style="margin:0; color:#6b7280; font-size:13px;">This is an automated receipt. Please do not reply to this email.</p>
    </div>
  `;

  const fullHtml = `
    <!DOCTYPE html>
    <html lang="en">
    ${head}
    <body>
      <div style="font-family: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color:#f6f7fb; padding:40px 16px;">
        ${header}
        ${html}
        ${footer}
      </div>
    </body>
    </html>
  `;

  return { subject, html: fullHtml };
};

/**
 * Sends a payment receipt email.
 * @param {object} options
 * @param {string} options.to - The recipient's email address.
 * @param {string} options.firstName - The recipient's first name.
 * @param {object} options.event - The event details (name, type, startDate, location).
 * @param {object} options.payment - The payment details (amount, method, paidAt, transactionId).
 * @param {string} options.registrationId - The registration ID.
 */
export const sendPaymentReceiptEmail = async ({ to, firstName, event, payment, registrationId }) => {
  try {
    const { subject, html } = getPaymentReceiptEmailTemplate({
      firstName,
      event,
      payment,
      registrationId
    });

    await sendEmail(to, subject, html);
    console.log(`Payment receipt email sent to ${to}`);

  } catch (error) {
    console.error(`Failed to send payment receipt email to ${to}:`, error);
    // Don't throw - we don't want email failures to break the payment flow
  }
};

/**
 * Sends a workshop attendance certificate email.
 * @param {object} options
 * @param {string} options.to - The recipient's email address.
 * @param {string} options.firstName - The recipient's first name.
 * @param {string} options.workshopName - The workshop name.
 * @param {Buffer} options.certificatePdf - The PDF certificate buffer.
 * @param {string} options.certificateFilename - The filename for the certificate attachment.
 */
export const sendWorkshopCertificateEmail = async ({ to, firstName, workshopName, certificatePdf, certificateFilename }) => {
  const year = new Date().getFullYear();
  const subject = `Your Workshop Certificate - ${workshopName}`;

  const head = `
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
        body {
          font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          background-color: #f6f7fb;
          margin: 0;
          padding: 0;
        }
      </style>
    </head>
  `;

  const header = `
    <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; box-shadow: 0 6px 20px rgba(15,23,36,0.08);">
      <div style="padding:20px 28px; border-bottom:1px solid rgba(15,23,36,0.04); display:flex; align-items:center; gap:12px;">
        <div style="width:44px; height:44px; border-radius:8px; background:linear-gradient(135deg,#4F4CEE 0%,#7B6BFF 100%); display:flex; align-items:center; justify-content:center; color:white; font-weight:700; font-size:18px;">
          N
        </div>
        <div>
          <div style="font-size:18px; font-weight:700; color:#0f1724;">Nazamly</div>
          <div style="font-size:12px; color:#7d8799;">German University in Cairo</div>
        </div>
      </div>
  `;

  const body = `
      <div style="padding:32px 28px;">
        <h1 style="margin:0 0 12px 0; font-size:24px; font-weight:700; color:#0f1724; line-height:1.3;">
          🎉 Congratulations, ${firstName}!
        </h1>
        <p style="margin:0 0 20px 0; font-size:15px; color:#4d5c70; line-height:1.6;">
          We are pleased to confirm that you have successfully completed the workshop:
        </p>
        <div style="background:linear-gradient(135deg,rgba(79,76,238,0.08) 0%,rgba(123,107,255,0.08) 100%); border-radius:8px; padding:20px; margin-bottom:24px;">
          <div style="font-size:18px; font-weight:600; color:#4F4CEE; margin-bottom:4px;">
            ${workshopName}
          </div>
        </div>
        <p style="margin:0 0 20px 0; font-size:15px; color:#4d5c70; line-height:1.6;">
          Your certificate of attendance is attached to this email. You can download and keep it for your records.
        </p>
        <div style="background:#f8f9fc; border-left:3px solid #4F4CEE; border-radius:6px; padding:16px 20px; margin-bottom:24px;">
          <p style="margin:0; font-size:14px; color:#4d5c70; line-height:1.5;">
            <strong style="color:#0f1724;">📎 Attachment:</strong> Your certificate is included as a PDF file with this email.
          </p>
        </div>
        <p style="margin:0 0 8px 0; font-size:15px; color:#4d5c70; line-height:1.6;">
          Thank you for participating in this workshop. We hope you found it valuable and enriching.
        </p>
        <p style="margin:0; font-size:15px; color:#4d5c70; line-height:1.6;">
          Keep learning and growing with Nazamly!
        </p>
      </div>
  `;

  const footer = `
      <div style="padding:24px 28px; border-top:1px solid rgba(15,23,36,0.04); background:#fafbfc;">
        <p style="margin:0 0 8px 0; font-size:13px; color:#7d8799; line-height:1.5;">
          Best regards,<br/>
          <strong style="color:#4d5c70;">The Nazamly Team</strong>
        </p>
        <p style="margin:0; font-size:12px; color:#a3aab5; line-height:1.5;">
          German University in Cairo<br/>
          This email was sent by Nazamly Event Management System.
        </p>
      </div>
    </div>
    <div style="max-width:600px; margin:16px auto 0; text-align:center;">
      <p style="margin:0; font-size:12px; color:#a3aab5;">
        © ${year} Nazamly. All rights reserved.
      </p>
    </div>
  `;

  const fullHtml = `
    <!DOCTYPE html>
    <html lang="en">
    ${head}
    <body>
      <div style="font-family: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color:#f6f7fb; padding:40px 16px;">
        ${header}
        ${body}
        ${footer}
      </div>
    </body>
    </html>
  `;

  // Prepare attachment
  const attachments = [{
    filename: certificateFilename,
    content: certificatePdf,
    contentType: 'application/pdf'
  }];

  try {
    await sendEmail(to, subject, fullHtml, attachments);
    console.log(`Workshop certificate email sent to ${to}`);
  } catch (error) {
    console.error(`Failed to send certificate email to ${to}:`, error);
    throw new Error(`Failed to send certificate email: ${error.message}`);
  }
};

/**
 * Sends an ushering signup confirmation email with calendar link.
 * @param {object} options
 * @param {string} options.to - The recipient's email address.
 * @param {string} options.firstName - The recipient's first name.
 * @param {string} options.eventName - The event name.
 * @param {string} options.teamName - The selected team name.
 * @param {string} options.calendarLink - The calendar link to book interview slot.
 * @param {string} options.compensation - The compensation details.
 * @param {Date} options.deadline - The signup deadline.
 */
export const sendUsheringSignupConfirmationEmail = async ({ 
  to, 
  firstName, 
  eventName, 
  teamName, 
  calendarLink, 
  compensation,
  deadline 
}) => {
  try {
    const year = new Date().getFullYear();
    const subject = `Ushering Application Confirmed - ${eventName}`;

    const formatDate = (date) => {
      const d = new Date(date);
      return d.toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    const head = `
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
          body { margin: 0; padding: 0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
        </style>
      </head>
    `;

    const header = `
      <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; box-shadow: 0 6px 20px rgba(15,23,36,0.08);">
        <div style="padding:20px 28px; border-bottom:1px solid rgba(15,23,36,0.04); display:flex; align-items:center; gap:12px;">
          <div style="width:44px; height:44px; border-radius:8px; background:linear-gradient(135deg,#4F4CEE 0%,#7B6BFF 100%); display:flex; align-items:center; justify-content:center; color:white; font-weight:700; font-size:18px;">
            N
          </div>
          <div>
            <div style="font-size:18px; font-weight:700; color:#0f1724;">Nazamly</div>
            <div style="font-size:12px; color:#7d8799;">German University in Cairo</div>
          </div>
        </div>
    `;

    const body = `
        <div style="padding:28px;">
          <div style="text-align:center; margin-bottom:24px;">
            <div style="display:inline-block; background:linear-gradient(135deg,#10b981 0%,#059669 100%); color:white; padding:8px 16px; border-radius:20px; font-weight:600; font-size:14px;">
              ✓ Application Confirmed
            </div>
          </div>
          
          <h2 style="margin:0 0 10px 0; color:#0f1724; font-size:20px;">Hi ${firstName},</h2>
          <p style="margin:0 0 18px 0; color:#374151; font-size:15px; line-height:1.5;">
            Thank you for applying to be an usher for <strong>${eventName}</strong>! Your application has been successfully received.
          </p>

          <div style="background:#f0f9ff; border-left:4px solid #3b82f6; padding:20px; border-radius:8px; margin:24px 0;">
            <div style="font-weight:600; color:#1e3a8a; margin-bottom:16px; font-size:16px;">Application Details</div>
            <div style="color:#1e40af; font-size:14px; line-height:1.8;">
              <div style="margin-bottom:8px;"><strong>Event:</strong> ${eventName}</div>
              <div style="margin-bottom:8px;"><strong>Team:</strong> ${teamName}</div>
              <div style="margin-bottom:8px;"><strong>Compensation:</strong> ${compensation}</div>
              <div style="margin-bottom:8px;"><strong>Deadline:</strong> ${formatDate(deadline)}</div>
            </div>
          </div>

          <div style="background:#fef3c7; border-left:4px solid #f59e0b; padding:20px; border-radius:8px; margin:24px 0;">
            <div style="font-weight:600; color:#92400e; margin-bottom:12px; font-size:16px;">📅 Next Step: Book Your Interview</div>
            <p style="margin:0 0 16px 0; color:#78350f; font-size:14px; line-height:1.6;">
              To complete your application, please book an interview slot using the calendar link below:
            </p>
            <div style="text-align:center; margin:20px 0;">
              <a href="${calendarLink}"
                 style="background:linear-gradient(90deg,#f59e0b 0%,#d97706 100%); color:#fff; padding:14px 28px; text-decoration:none; border-radius:10px; display:inline-block; font-weight:600; font-size:15px;">
                Book Interview Slot
              </a>
            </div>
            <p style="margin:0; color:#78350f; font-size:13px; text-align:center;">
              Or copy this link: <a href="${calendarLink}" style="color:#d97706; word-break:break-all;">${calendarLink}</a>
            </p>
          </div>

          <hr style="border:none; border-top:1px solid rgba(15,23,36,0.04); margin:24px 0;" />
          <p style="margin:0; color:#6b7280; font-size:13px;">
            If you have any questions about the ushering position or interview process, please contact the Events Office.
          </p>
        </div>
    `;

    const footer = `
        <div style="padding:24px 28px; border-top:1px solid rgba(15,23,36,0.04); background:#fafbfc;">
          <p style="margin:0 0 8px 0; font-size:13px; color:#7d8799; line-height:1.5;">
            Best regards,<br/>
            <strong style="color:#4d5c70;">The Nazamly Events Team</strong>
          </p>
          <p style="margin:0; font-size:12px; color:#a3aab5; line-height:1.5;">
            German University in Cairo<br/>
            This email was sent by Nazamly Event Management System.
          </p>
        </div>
      </div>
      <div style="max-width:600px; margin:16px auto 0; text-align:center;">
        <p style="margin:0; font-size:12px; color:#a3aab5;">
          © ${year} Nazamly. All rights reserved.
        </p>
      </div>
    `;

    const fullHtml = `
      <!DOCTYPE html>
      <html lang="en">
      ${head}
      <body>
        <div style="font-family: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color:#f6f7fb; padding:40px 16px;">
          ${header}
          ${body}
          ${footer}
        </div>
      </body>
      </html>
    `;

    await sendEmail(to, subject, fullHtml);
    console.log(`Ushering signup confirmation email sent to ${to}`);

  } catch (error) {
    console.error(`Failed to send ushering signup email to ${to}:`, error);
    // Don't throw - we don't want email failures to break the signup flow
  }
};

/**
 * Sends a waitlist vacancy notification email when a spot opens up
 * @param {object} options
 * @param {string} options.to - The recipient's email address.
 * @param {string} options.firstName - The recipient's first name.
 * @param {object} options.event - The event details.
 */
export const sendWaitlistVacancyEmail = async ({ to, firstName, event }) => {
  try {
    const year = new Date().getFullYear();

    const formatDate = (date) => {
      const d = new Date(date);
      return d.toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    const formatDateOnly = (date) => {
      const d = new Date(date);
      return d.toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    };

    // Build registration URL
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const registrationUrl = `${frontendUrl}/events?eventId=${event.id}&action=register`;

    const subject = `🎉 Spot Available: ${event.name}`;

    const head = `
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
      </head>
    `;

    const header = `
      <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; box-shadow: 0 6px 20px rgba(15,23,36,0.08);">
        <div style="padding:20px 28px; border-bottom:1px solid rgba(15,23,36,0.04); display:flex; align-items:center; gap:12px;">
          <div style="width:44px; height:44px; border-radius:8px; background:linear-gradient(135deg,#4F4CEE 0%,#7B6BFF 100%); display:flex; align-items:center; justify-content:center; color:white; font-weight:700; font-size:18px;">
            N
          </div>
          <div>
            <div style="font-size:18px; font-weight:700; color:#0f1724;">Nazamly</div>
            <div style="font-size:12px; color:#7d8799;">German University in Cairo</div>
          </div>
        </div>
    `;

    const body = `
        <div style="padding:28px;">
          <div style="text-align:center; margin-bottom:24px;">
            <div style="display:inline-block; background:linear-gradient(135deg,#10b981 0%,#059669 100%); color:white; padding:8px 16px; border-radius:20px; font-weight:600; font-size:14px;">
              🎉 Spot Available!
            </div>
          </div>
          
          <h2 style="margin:0 0 10px 0; color:#0f1724; font-size:20px;">Great news, ${firstName}!</h2>
          <p style="margin:0 0 18px 0; color:#374151; font-size:15px; line-height:1.5;">
            A spot has just opened up for <strong>${event.name}</strong> that you were waitlisted for!
          </p>

          <div style="background:#fef3c7; border-left:4px solid #f59e0b; padding:16px 20px; border-radius:8px; margin:20px 0;">
            <p style="margin:0; font-size:14px; color:#92400e; line-height:1.5;">
              <strong style="color:#78350f;">⚡ Act fast!</strong> Spots are available on a first-come, first-served basis. Register now to secure your place.
            </p>
          </div>

          <div style="background:#f0f9ff; border-left:4px solid #3b82f6; padding:20px; border-radius:8px; margin:24px 0;">
            <div style="font-weight:600; color:#1e3a8a; margin-bottom:16px; font-size:16px;">Event Details</div>
            <div style="color:#1e40af; font-size:14px; line-height:1.8;">
              <div style="margin-bottom:8px;"><strong>Event Name:</strong> ${event.name}</div>
              <div style="margin-bottom:8px;"><strong>Event Type:</strong> ${event.type}</div>
              ${event.startDate ? `<div style="margin-bottom:8px;"><strong>Date:</strong> ${formatDate(event.startDate)}</div>` : ''}
              ${event.location ? `<div style="margin-bottom:8px;"><strong>Location:</strong> ${event.location}</div>` : ''}
              ${event.registrationDeadline ? `<div style="margin-bottom:8px;"><strong>Registration Deadline:</strong> ${formatDateOnly(event.registrationDeadline)}</div>` : ''}
            </div>
          </div>

          <div style="text-align:center; margin:26px 0;">
            <a href="${registrationUrl}"
               style="background:linear-gradient(90deg,#4F4CEE 0%,#7B6BFF 100%); color:#fff; padding:14px 32px; text-decoration:none; border-radius:10px; display:inline-block; font-weight:600; font-size:15px;">
              Register Now
            </a>
          </div>

          <p style="margin:24px 0 8px 0; font-size:15px; color:#4d5c70; line-height:1.6;">
            Click the button above to register for this event. If you're no longer interested, no action is needed.
          </p>

          <p style="margin:0; font-size:14px; color:#7d8799; line-height:1.5;">
            <em>Note: You have been automatically removed from the waitlist. All waitlisted users were notified simultaneously.</em>
          </p>
        </div>
    `;

    const footer = `
        <div style="padding:24px 28px; border-top:1px solid rgba(15,23,36,0.04); background:#fafbfc;">
          <p style="margin:0 0 8px 0; font-size:13px; color:#7d8799; line-height:1.5;">
            Best regards,<br/>
            <strong style="color:#4d5c70;">The Nazamly Events Team</strong>
          </p>
          <p style="margin:0; font-size:12px; color:#a3aab5; line-height:1.5;">
            German University in Cairo<br/>
            This email was sent by Nazamly Event Management System.
          </p>
        </div>
      </div>
      <div style="max-width:600px; margin:16px auto 0; text-align:center;">
        <p style="margin:0; font-size:12px; color:#a3aab5;">
          © ${year} Nazamly. All rights reserved.
        </p>
      </div>
    `;

    const fullHtml = `
      <!DOCTYPE html>
      <html lang="en">
      ${head}
      <body>
        <div style="font-family: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color:#f6f7fb; padding:40px 16px;">
          ${header}
          ${body}
          ${footer}
        </div>
      </body>
      </html>
    `;

    await sendEmail(to, subject, fullHtml);
    console.log(`Waitlist vacancy email sent to ${to} for event: ${event.name}`);

  } catch (error) {
    console.error(`Failed to send waitlist vacancy email to ${to}:`, error);
    throw new Error(`Failed to send waitlist vacancy email: ${error.message}`);
  }
};