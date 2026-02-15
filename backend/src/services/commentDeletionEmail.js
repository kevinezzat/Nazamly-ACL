import { sendEmail } from '../utils/mailer.js';

/**
 * Generates the subject and HTML content for a comment deletion warning email.
 * @param {object} options
 * @param {string} options.firstName - The user's first name.
 * @param {string} options.commentText - The deleted comment text.
 * @param {string} options.eventName - The event name where the comment was posted.
 * @returns {{subject: string, html: string}}
 */
const getCommentDeletionEmailTemplate = ({ firstName, commentText, eventName }) => {
  const year = new Date().getFullYear();
  const subject = '⚠️ Warning: Your Comment Was Removed';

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
        <div style="width:44px; height:44px; border-radius:8px; background:linear-gradient(135deg,#FF6B6B 0%,#FF8E53 100%); display:flex; align-items:center; justify-content:center; color:white; font-weight:700; font-size:18px;">
          ⚠️
        </div>
        <div>
          <div style="font-size:16px; font-weight:700; color:#0f1724;">Nazamly</div>
          <div style="font-size:13px; color:#64748b;">Community Guidelines</div>
        </div>
      </div>
  `;

  const footer = `
      <div style="padding:24px 28px; background:#f8f9fc; border-top:1px solid rgba(15,23,36,0.04); text-align:center;">
        <p style="margin:0 0 12px; font-size:13px; color:#64748b;">
          This is an automated message from Nazamly.
        </p>
        <p style="margin:0; font-size:12px; color:#94a3b8;">
          © ${year} Nazamly. All rights reserved.
        </p>
      </div>
    </div>
  `;

  const html = `
    <div style="padding:32px 28px;">
      <h1 style="margin:0 0 24px; font-size:26px; font-weight:700; color:#0f1724; line-height:1.3;">
        Comment Removed for Inappropriate Content
      </h1>
      
      <p style="margin:0 0 20px; font-size:15px; line-height:1.6; color:#475569;">
        Hello ${firstName},
      </p>

      <div style="background:#FFF4E6; border-left:4px solid #FF6B6B; padding:16px 20px; margin:24px 0; border-radius:6px;">
        <p style="margin:0 0 8px; font-size:14px; font-weight:600; color:#C92A2A;">
          Your comment has been removed by a moderator
        </p>
        <p style="margin:0; font-size:13px; color:#862E0A; line-height:1.5;">
          The comment was found to violate our community guidelines and has been deleted.
        </p>
      </div>

      <div style="background:#f8f9fc; padding:20px; border-radius:8px; margin:24px 0;">
        <p style="margin:0 0 12px; font-size:13px; font-weight:600; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">
          Event
        </p>
        <p style="margin:0 0 16px; font-size:15px; font-weight:600; color:#0f1724;">
          ${eventName}
        </p>
        
        <p style="margin:0 0 12px; font-size:13px; font-weight:600; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">
          Deleted Comment
        </p>
        <p style="margin:0; font-size:14px; color:#475569; font-style:italic; line-height:1.6; padding:12px; background:white; border-radius:6px; border:1px solid #e2e8f0;">
          "${commentText}"
        </p>
      </div>

      <div style="background:#FEF3C7; border-left:4px solid #F59E0B; padding:16px 20px; margin:24px 0; border-radius:6px;">
        <p style="margin:0 0 12px; font-size:14px; font-weight:600; color:#92400E;">
          ⚠️ Warning
        </p>
        <p style="margin:0; font-size:13px; color:#78350F; line-height:1.6;">
          Repeated violations of our community guidelines may result in restrictions or suspension of your account. Please ensure all future comments are respectful and appropriate.
        </p>
      </div>

      <div style="margin:28px 0 0; padding:20px; background:#EFF6FF; border-radius:8px; border:1px solid #BFDBFE;">
        <p style="margin:0 0 12px; font-size:14px; font-weight:600; color:#1E40AF;">
          Community Guidelines
        </p>
        <ul style="margin:0; padding-left:20px; font-size:13px; color:#1E3A8A; line-height:1.8;">
          <li>Be respectful and courteous to others</li>
          <li>No offensive, abusive, or discriminatory language</li>
          <li>Stay on topic and relevant to the event</li>
          <li>No spam or promotional content</li>
          <li>Respect privacy and confidentiality</li>
        </ul>
      </div>

      <p style="margin:28px 0 0; font-size:14px; line-height:1.6; color:#64748b;">
        If you believe this was a mistake, please contact our support team.
      </p>

      <p style="margin:20px 0 0; font-size:14px; line-height:1.6; color:#475569;">
        Thank you for your understanding,<br>
        <span style="font-weight:600; color:#0f1724;">The Nazamly Team</span>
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
        ${html}
        ${footer}
      </div>
    </body>
    </html>
  `;

  return { subject, html: fullHtml };
};

/**
 * Sends a comment deletion warning email (Requirement 21).
 * @param {object} options
 * @param {string} options.to - The recipient's email address.
 * @param {string} options.firstName - The recipient's first name.
 * @param {string} options.commentText - The deleted comment text.
 * @param {string} options.eventName - The event name where the comment was posted.
 */
export const sendCommentDeletionWarningEmail = async ({ to, firstName, commentText, eventName }) => {
  try {
    const { subject, html } = getCommentDeletionEmailTemplate({
      firstName,
      commentText,
      eventName
    });

    await sendEmail(to, subject, html);

  } catch (error) {
    console.error(`Failed to send comment deletion warning email to ${to}:`, error);
    // Don't throw - we don't want email failures to break the deletion operation
  }
};
