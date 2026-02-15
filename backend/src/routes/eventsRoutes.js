import express from 'express';
import { createEventHandler, createBazaarHandler, createTripHandler, createConferenceHandler, createWorkshopHandler, getMyWorkshopsHandler, getWorkshopParticipantsHandler, getAllWorkshopsHandler, publishWorkshopHandler, rejectWorkshopHandler, requestWorkshopEditsHandler, updateWorkshopStatusHandler, updateEventHandler, getAllEventsHandler, deleteEventHandler, getEventByIdHandler, archiveEventHandler, unarchiveEventHandler, autoArchivePastEventsHandler, exportEventRegistrationsHandler, updateEventRestrictionsHandler, uploadEventHeroImageHandler, uploadEventGalleryImagesHandler, deleteEventHeroImageHandler, deleteEventGalleryImageHandler } from '../controllers/eventsController.js';
import { generateQRCodeHandler, verifyExternalVisitorToken } from '../controllers/qrCodeController.js';
import { markAttendanceAndSendCertificateHandler } from '../controllers/certificateController.js';
import { authenticate, authorize, optionalAuthenticate } from '../middleware/authMiddleware.js';
import { uploadSingleImage, uploadMultipleImages, handleUploadError } from '../middleware/uploadMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

// Validate :eventId across all routes (prevents CastError and 500s)
router.param('eventId', (req, res, next, id) => {
	if (!/^[0-9a-fA-F]{24}$/.test(id)) {
		return res.status(400).json({ message: 'Invalid event id' });
	}
	next();
});

// GET /api/events/external/verify - Public endpoint for external visitors to view event details via QR code
router.get('/external/verify', verifyExternalVisitorToken);

// GET /api/events - Public endpoint with optional auth for isFavorite
router.get('/', optionalAuthenticate, getAllEventsHandler);

// POST /api/events - Unified event creation endpoint (EventOffice for Bazaar/Trip/Conference, Professor for Workshop)
router.post('/', authenticate, createEventHandler);

// POST /api/events/archive/auto - Auto-archive all past events (Req 47)
router.post('/archive/auto', authenticate, authorize(ROLES.EVENT_OFFICE), autoArchivePastEventsHandler);

// GET /api/events/my-workshops - Professors can view their own workshops (Req 37)
router.get('/my-workshops', authenticate, authorize(ROLES.PROFESSOR), getMyWorkshopsHandler);

// GET /api/events/workshops - EventOffice can view all workshops for review
router.get('/workshops', authenticate, authorize(ROLES.EVENT_OFFICE), getAllWorkshopsHandler);

// PATCH /api/events/workshops/:eventId/status - EventOffice updates workshop status (publish/reject/request-edits)
router.patch('/workshops/:eventId/status', authenticate, authorize(ROLES.EVENT_OFFICE), updateWorkshopStatusHandler);

// PATCH /api/events/:eventId/archive - Archive an event (Req 47)
router.patch('/:eventId/archive', authenticate, authorize(ROLES.EVENT_OFFICE), archiveEventHandler);

// PATCH /api/events/:eventId/unarchive - Unarchive an event (Req 47)
router.patch('/:eventId/unarchive', authenticate, authorize(ROLES.EVENT_OFFICE), unarchiveEventHandler);

// PATCH /api/events/:eventId/restrictions - Update event access restrictions (Req 50)
router.patch('/:eventId/restrictions', authenticate, authorize(ROLES.EVENT_OFFICE), updateEventRestrictionsHandler);

// Event photo upload routes
// POST /api/events/:eventId/hero-image - Upload hero image
router.post(
  '/:eventId/hero-image',
  authenticate,
  authorize(ROLES.EVENT_OFFICE, ROLES.PROFESSOR, ROLES.ADMIN),
  uploadSingleImage('heroImage'),
  handleUploadError,
  uploadEventHeroImageHandler
);

// POST /api/events/:eventId/images - Upload gallery images (max 5 total)
router.post(
  '/:eventId/images',
  authenticate,
  authorize(ROLES.EVENT_OFFICE, ROLES.PROFESSOR, ROLES.ADMIN),
  uploadMultipleImages('images', 5),
  handleUploadError,
  uploadEventGalleryImagesHandler
);

// DELETE /api/events/:eventId/hero-image - Delete hero image
router.delete(
  '/:eventId/hero-image',
  authenticate,
  authorize(ROLES.EVENT_OFFICE, ROLES.PROFESSOR, ROLES.ADMIN),
  deleteEventHeroImageHandler
);

// DELETE /api/events/:eventId/images/:publicId - Delete specific gallery image
router.delete(
  '/:eventId/images/:publicId',
  authenticate,
  authorize(ROLES.EVENT_OFFICE, ROLES.PROFESSOR, ROLES.ADMIN),
  deleteEventGalleryImageHandler
);

// GET /api/events/:eventId/export - Export event registrations to Excel (Req 49)
router.get('/:eventId/export', authenticate, authorize(ROLES.EVENT_OFFICE), exportEventRegistrationsHandler);

// GET /api/events/:eventId/qr-code - Generate QR code for external visitors (Req 51)
router.get('/:eventId/qr-code', authenticate, authorize(ROLES.EVENT_OFFICE), generateQRCodeHandler);

// GET /api/events/:eventId/participants - Professors can view participants in their workshops
router.get('/:eventId/participants', authenticate, authorize(ROLES.PROFESSOR), getWorkshopParticipantsHandler);

// POST /api/events/:eventId/mark-attendance-certificate - Mark attendance and send certificate for workshop
router.post('/:eventId/mark-attendance-certificate', authenticate, authorize(ROLES.PROFESSOR), markAttendanceAndSendCertificateHandler);

// GET /api/events/:eventId - Public endpoint with optional auth for isFavorite (must be after specific routes)
router.get('/:eventId', optionalAuthenticate, getEventByIdHandler);

// PUT /api/events/:eventId - EventOffice/Professors can edit, controller also checks ownership (Req 36)
router.put('/:eventId', authenticate, authorize(ROLES.EVENT_OFFICE, ROLES.PROFESSOR), updateEventHandler);

// DELETE /api/events/:eventId - Admin/EventOffice can delete events (only if no registrations)
router.delete('/:eventId', authenticate, authorize(ROLES.ADMIN, ROLES.EVENT_OFFICE), deleteEventHandler);

export default router;
