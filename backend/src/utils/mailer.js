/**
 * Email utility for sending emails using Nodemailer
 */

import nodemailer from 'nodemailer';

/**
 * Create transporter lazily to ensure environment variables are loaded
 */
const getTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT) || 587,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
};

/**
 * Send an email
 * @param {string} to - Recipient email address
 * @param {string} subject - Email subject
 * @param {string} html - HTML content of the email
 * @param {Array} attachments - Optional array of attachments
 * @returns {Promise<void>}
 */
export const sendEmail = async (to, subject, html, attachments = []) => {
  try {
    const transporter = getTransporter();
    
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html,
      attachments
    });
    console.log(`Email sent successfully to ${to}`);
  } catch (error) {
    console.error('Error sending email:', error);
    throw new Error('Failed to send email');
  }
};
