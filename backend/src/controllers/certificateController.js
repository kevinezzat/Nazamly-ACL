import Event from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import User from '../models/User.js';
import { sendCertificateEmail } from '../services/certificateService.js';
import { 
  eventIdParamSchema, 
  generateCertificateBodySchema 
} from '../validators/certificateValidator.js';

/**
 * Mark workshop attendance and send certificate to a user
 * POST /api/events/:eventId/mark-attendance-certificate
 * Allowed roles: Professor (only the workshop creator)
 */
export const markAttendanceAndSendCertificateHandler = async (req, res) => {
  try {
    // Validate event ID parameter
    const { error: paramError } = eventIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    // Validate request body
    const { error: bodyError, value } = generateCertificateBodySchema.validate(req.body);
    if (bodyError) {
      return res.status(400).json({ message: bodyError.details[0].message });
    }

    const { eventId } = req.params;
    const { userId } = value;
    const professorId = req.user._id?.toString() || req.user.id;

    // 1. Fetch the event
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // 2. Validate event is a workshop
    if (event.type !== 'Workshop') {
      return res.status(400).json({ 
        message: 'Attendance certificates can only be issued for workshops' 
      });
    }

    // 3. Validate professor is the creator
    const eventCreatorId = event.creator?.toString();
    if (eventCreatorId !== professorId) {
      return res.status(403).json({ 
        message: 'Only the workshop creator can mark attendance and issue certificates' 
      });
    }

    // 4. Validate workshop has ended
    const now = new Date();
    if (!event.endDate || new Date(event.endDate) >= now) {
      return res.status(400).json({ 
        message: 'Attendance can only be marked for completed workshops (endDate must be in the past)' 
      });
    }

    // 5. Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // 6. Find registration record
    const registration = await EventRegistration.findOne({
      event: eventId,
      user: userId
    });

    if (!registration) {
      return res.status(404).json({ 
        message: 'User is not registered for this workshop' 
      });
    }

    // 7. Check if already marked as attended (idempotent)
    if (registration.status === 'Attended') {
      return res.status(400).json({ 
        message: 'User attendance has already been marked and certificate was previously sent' 
      });
    }

    // 8. Validate registration status is eligible (not Cancelled or NoShow)
    if (registration.status === 'Cancelled') {
      return res.status(400).json({ 
        message: 'Cannot mark attendance: Registration was cancelled' 
      });
    }

    if (registration.status === 'NoShow') {
      return res.status(400).json({ 
        message: 'Cannot issue certificate: User was marked as no-show. Please update status first if this was an error.' 
      });
    }

    // 9. Update registration status to Attended
    registration.status = 'Attended';
    await registration.save();

    // 10. Generate and send certificate
    await sendCertificateEmail({ registration, event });

    // 11. Return success response
    res.status(200).json({
      message: 'Attendance marked and certificate sent successfully',
      data: {
        recipientEmail: registration.registrationData.email,
        recipientName: `${registration.registrationData.firstName} ${registration.registrationData.lastName}`,
        workshopName: event.name,
        certificateId: registration._id.toString(),
        status: registration.status
      }
    });

  } catch (error) {
    console.error('Error marking attendance and sending certificate:', error);
    
    // Check if it's an email sending error
    if (error.message && error.message.includes('Failed to send certificate email')) {
      return res.status(500).json({ 
        message: 'Attendance marked but failed to send certificate email',
        error: error.message 
      });
    }

    res.status(500).json({ 
      message: 'An error occurred while processing the request',
      error: error.message 
    });
  }
};
