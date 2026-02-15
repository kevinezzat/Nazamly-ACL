import express from 'express';
import {
  createMatchRequestHandler,
  getMatchRequestsHandler,
  getMyMatchRequestsHandler,
  cancelMatchRequestHandler,
  deleteMatchRequestHandler,
  joinMatchRequestHandler
} from '../controllers/matchRequestController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

// Define allowed roles for match requests (all except Vendor, Admin, EventOffice)
const MATCH_REQUEST_ROLES = [ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR];

// All routes require authentication
router.use(authenticate);

// GET /api/match-requests
// Get all active match requests with filters
// Query params: sport, date, timeSlot, skillLevel, courtId, page, limit
router.get(
  '/',
  authorize(...MATCH_REQUEST_ROLES),
  getMatchRequestsHandler
);

// GET /api/match-requests/my-requests
// Get user's own match requests
// Query params: status, page, limit
router.get(
  '/my-requests',
  authorize(...MATCH_REQUEST_ROLES),
  getMyMatchRequestsHandler
);

// POST /api/match-requests
// Create a new match request
// Body: { courtId, sport, date, timeSlot, skillLevel, contactInfo }
router.post(
  '/',
  authorize(...MATCH_REQUEST_ROLES),
  createMatchRequestHandler
);

// PATCH /api/match-requests/:requestId/cancel
// Cancel a match request
router.patch(
  '/:requestId/cancel',
  authorize(...MATCH_REQUEST_ROLES),
  cancelMatchRequestHandler
);

// DELETE /api/match-requests/:requestId
// Delete a match request
router.delete(
  '/:requestId',
  authorize(...MATCH_REQUEST_ROLES),
  deleteMatchRequestHandler
);

// POST /api/match-requests/:id/join
// Join a match request
router.post(
  '/:id/join',
  authorize(...MATCH_REQUEST_ROLES),
  joinMatchRequestHandler
);

export default router;
