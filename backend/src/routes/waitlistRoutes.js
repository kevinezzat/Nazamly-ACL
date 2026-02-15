import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import {
  joinWaitlistHandler,
  leaveWaitlistHandler,
  getMyWaitlistHandler,
  checkWaitlistStatusHandler,
  getEventWaitlistHandler
} from '../controllers/waitlistController.js';
import ROLES from '../constants/roles.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// User routes (Students, Staff, TA, Professor)
const allowedRoles = [ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR];

// Get user's own waitlisted events
router.get(
  '/my-waitlist',
  authorize(...allowedRoles),
  getMyWaitlistHandler
);

// Check if user is on waitlist for a specific event
router.get(
  '/:eventId/check',
  authorize(...allowedRoles),
  checkWaitlistStatusHandler
);

// Join waitlist for an event
router.post(
  '/:eventId',
  authorize(...allowedRoles),
  joinWaitlistHandler
);

// Leave waitlist for an event
router.delete(
  '/:eventId',
  authorize(...allowedRoles),
  leaveWaitlistHandler
);

// Admin/EventOffice routes
// Get all waitlisted users for a specific event
router.get(
  '/event/:eventId',
  authorize(ROLES.ADMIN, ROLES.EVENT_OFFICE),
  getEventWaitlistHandler
);

export default router;
