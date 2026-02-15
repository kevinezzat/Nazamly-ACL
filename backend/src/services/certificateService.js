import PDFDocument from 'pdfkit';
import { sendWorkshopCertificateEmail } from './emailService.js';

/**
 * Generates a PDF certificate buffer for workshop attendance
 * @param {Object} data - Certificate data
 * @param {string} data.studentName - Full name of the student
 * @param {string} data.studentEmail - Email of the student
 * @param {string} data.universityId - University ID of the student
 * @param {string} data.workshopName - Name of the workshop
 * @param {string} data.workshopDescription - Description of the workshop
 * @param {Date} data.startDate - Workshop start date
 * @param {Date} data.endDate - Workshop end date
 * @param {string} data.location - Workshop location
 * @param {string} data.professorName - Name of the professor/instructor
 * @param {string} data.certificateId - Unique certificate ID
 * @param {Date} data.issueDate - Certificate issue date
 * @returns {Promise<Buffer>} PDF buffer
 */
export const generateCertificatePdf = async (data) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margins: { top: 50, bottom: 50, left: 50, right: 50 }
      });

      const chunks = [];
      
      // Collect PDF data
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Certificate Design
      const pageWidth = doc.page.width;
      const pageHeight = doc.page.height;

      // Border
      doc.lineWidth(3)
         .strokeColor('#4F4CEE')
         .rect(30, 30, pageWidth - 60, pageHeight - 60)
         .stroke();

      doc.lineWidth(1)
         .strokeColor('#7B6BFF')
         .rect(40, 40, pageWidth - 80, pageHeight - 80)
         .stroke();

      // Header - Nazamly Logo/Title
      doc.fontSize(36)
         .fillColor('#4F4CEE')
         .font('Helvetica-Bold')
         .text('NAZAMLY', 0, 80, { align: 'center' });

      doc.fontSize(14)
         .fillColor('#666666')
         .font('Helvetica')
         .text('German University in Cairo', 0, 125, { align: 'center' });

      // Certificate Title
      doc.fontSize(28)
         .fillColor('#333333')
         .font('Helvetica-Bold')
         .text('CERTIFICATE OF ATTENDANCE', 0, 180, { align: 'center' });

      // Divider line
      doc.moveTo(pageWidth / 2 - 150, 220)
         .lineTo(pageWidth / 2 + 150, 220)
         .strokeColor('#4F4CEE')
         .lineWidth(2)
         .stroke();

      // Main content
      doc.fontSize(14)
         .fillColor('#555555')
         .font('Helvetica')
         .text('This is to certify that', 0, 250, { align: 'center' });

      // Student Name
      doc.fontSize(24)
         .fillColor('#000000')
         .font('Helvetica-Bold')
         .text(data.studentName, 0, 280, { align: 'center' });

      // University ID
      doc.fontSize(12)
         .fillColor('#666666')
         .font('Helvetica')
         .text(`University ID: ${data.universityId}`, 0, 315, { align: 'center' });

      // Workshop details
      doc.fontSize(14)
         .fillColor('#555555')
         .font('Helvetica')
         .text('has successfully attended the workshop', 0, 345, { align: 'center' });

      // Workshop Name
      doc.fontSize(20)
         .fillColor('#4F4CEE')
         .font('Helvetica-Bold')
         .text(data.workshopName, 0, 375, { align: 'center' });

      // Workshop dates and location
      const startDateStr = new Date(data.startDate).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
      const endDateStr = new Date(data.endDate).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });

      doc.fontSize(12)
         .fillColor('#666666')
         .font('Helvetica')
         .text(`From ${startDateStr} to ${endDateStr}`, 0, 415, { align: 'center' });

      if (data.location) {
        doc.text(`Location: ${data.location}`, 0, 435, { align: 'center' });
      }

      // Footer section
      const footerY = pageHeight - 150;

      // Professor signature
      doc.fontSize(12)
         .fillColor('#333333')
         .font('Helvetica-Bold')
         .text('_____________________', 100, footerY, { width: 200, align: 'center' });
      
      doc.fontSize(11)
         .fillColor('#666666')
         .font('Helvetica')
         .text(data.professorName || 'Workshop Instructor', 100, footerY + 20, { width: 200, align: 'center' });
      
      doc.fontSize(10)
         .fillColor('#888888')
         .text('Instructor', 100, footerY + 35, { width: 200, align: 'center' });

      // Issue date
      const issueDateStr = new Date(data.issueDate).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
      
      doc.fontSize(12)
         .fillColor('#333333')
         .font('Helvetica-Bold')
         .text('_____________________', pageWidth - 300, footerY, { width: 200, align: 'center' });
      
      doc.fontSize(11)
         .fillColor('#666666')
         .font('Helvetica')
         .text(issueDateStr, pageWidth - 300, footerY + 20, { width: 200, align: 'center' });
      
      doc.fontSize(10)
         .fillColor('#888888')
         .text('Date of Issue', pageWidth - 300, footerY + 35, { width: 200, align: 'center' });

      // Certificate ID at bottom
      doc.fontSize(8)
         .fillColor('#AAAAAA')
         .font('Helvetica')
         .text(`Certificate ID: ${data.certificateId}`, 0, pageHeight - 60, { align: 'center' });

      // Finalize the PDF
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Generates and sends a workshop certificate via email
 * @param {Object} params
 * @param {Object} params.registration - EventRegistration document with populated event and user
 * @param {Object} params.event - Event document
 * @returns {Promise<void>}
 * @throws {Error} If email sending fails
 */
export const sendCertificateEmail = async ({ registration, event }) => {
  try {
    // Extract data from registration and event
    const studentName = `${registration.registrationData.firstName} ${registration.registrationData.lastName}`;
    const studentEmail = registration.registrationData.email;
    const universityId = registration.registrationData.universityId;
    
    // Prepare certificate data
    const certificateData = {
      studentName,
      studentEmail,
      universityId,
      workshopName: event.name,
      workshopDescription: event.description,
      startDate: event.startDate,
      endDate: event.endDate,
      location: event.location,
      professorName: event.professorName,
      certificateId: registration._id.toString(),
      issueDate: new Date()
    };

    // Generate PDF certificate
    const certificatePdf = await generateCertificatePdf(certificateData);

    // Send email with certificate attachment
    await sendWorkshopCertificateEmail({
      to: studentEmail,
      firstName: registration.registrationData.firstName,
      workshopName: event.name,
      certificatePdf,
      certificateFilename: `Certificate-${event.name.replace(/[^a-z0-9]/gi, '_')}.pdf`
    });
  } catch (error) {
    throw new Error(`Failed to send certificate email: ${error.message}`);
  }
};
