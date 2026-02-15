import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import {
  registerForEventHandler,
  cancelRegistrationHandler,
  getMyRegistrationsHandler,
  checkRegistrationHandler,
  getEventRegistrationsHandler,
  rateEventHandler,
  getEventRatingsHandler
} from '../controllers/registrationController.js';
import ROLES from '../constants/roles.js';

const router = express.Router();

// Public route - Get ratings for an event (no authentication required)
router.get(
  '/:eventId/ratings',
  getEventRatingsHandler
);

// All other routes require authentication
router.use(authenticate);

// User routes (Students, Staff, TA, Professor)
const allowedRoles = [ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR];

// Get user's own registrations
router.get(
  '/my-registrations',
  authorize(ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR),
  getMyRegistrationsHandler
);

// Check if user is registered for a specific event
router.get(
  '/:eventId/check',
  authorize(ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR),
  checkRegistrationHandler
);

// Register for an event
router.post(
  '/:eventId',
  authorize(ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR),
  registerForEventHandler
);

// Cancel registration
router.delete(
  '/:eventId',
  authorize(ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR),
  cancelRegistrationHandler
);

// Rate an event (Student, Staff, TA, Professor)
router.post(
  '/:eventId/rate',
  authorize(ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR),
  rateEventHandler
);

// Admin/EventOffice routes
// Get all registrations for a specific event
router.get(
  '/event/:eventId',
  authorize(ROLES.ADMIN, ROLES.EVENT_OFFICE),
  getEventRegistrationsHandler
);

export default router;
