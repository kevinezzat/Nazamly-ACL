/**
 * Court routes
 * Handles routes for court operations
 */

import express from 'express';
import { getAvailableCourts, getCourtById, getCourtAvailableSlots, reserveCourt } from '../controllers/courtController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

// Define allowed roles for viewing courts
const VIEW_COURT_ROLES = [ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR, ROLES.EVENT_OFFICE];

// GET /api/courts
// Get all courts with optional filtering by type, status, and date
// Query params: type (Basketball, Tennis, Football), status (Active, Maintenance, Closed), date, page, limit
// Authenticated - Student, Staff, TA, Professor, EventOffice
router.get('/', authenticate, authorize(...VIEW_COURT_ROLES), getAvailableCourts);

// GET /api/courts/:courtId
// Get a specific court by ID
// Authenticated - Student, Staff, TA, Professor, EventOffice
router.get('/:courtId', authenticate, authorize(...VIEW_COURT_ROLES), getCourtById);

// GET /api/courts/:courtId/available-slots
// Get available time slots for a specific court
// Query params: date (ISO date string YYYY-MM-DD)
// Authenticated - Student, Staff, TA, Professor, EventOffice
router.get('/:courtId/available-slots', authenticate, authorize(...VIEW_COURT_ROLES), getCourtAvailableSlots);

// POST /api/courts/:courtId/reserve
// Create a new court reservation
// Body: { date, startTime }
// Authenticated - Student, Staff, TA, Professor, EventOffice
router.post('/:courtId/reserve', authenticate, authorize(...VIEW_COURT_ROLES), reserveCourt);

export default router;
