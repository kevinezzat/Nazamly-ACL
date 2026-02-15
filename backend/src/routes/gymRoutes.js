/**
 * Gym routes
 * Handles routes for gym session operations
 */

import express from 'express';
import { 
  getGymSchedule, 
  getUpcomingSessions, 
  getGymSessionById, 
  getSessionTypes, 
  createGymSession, 
  getGymSessions, 
  deleteGymSession, 
  updateGymSession,
  registerForGymSession,
  cancelGymRegistration,
  getMyGymRegistrations,
  checkGymRegistration,
  getGymSessionRegistrations
} from '../controllers/gymController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

// Define allowed roles for viewing gym information
const VIEW_GYM_ROLES = [ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR, ROLES.EVENT_OFFICE];

// Define allowed roles for gym registration
const REGISTER_GYM_ROLES = [ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR];

// Define allowed roles for viewing registrations (admin)
const VIEW_REGISTRATIONS_ROLES = [ROLES.ADMIN, ROLES.EVENT_OFFICE];

// GET /api/gym/sessions
// Consolidated endpoint for gym sessions (replaces /schedule and /upcoming)
// Query params: view (schedule|upcoming), month, year, limit, sessionType
// Authenticated - Student, Staff, TA, Professor, EventOffice
router.get('/sessions', authenticate, authorize(...VIEW_GYM_ROLES), getGymSessions);

// GET /api/gym/schedule
// Get gym schedule for a specific month
// Query params: month (1-12), year (e.g., 2025), sessionType (optional)
// Authenticated - Student, Staff, TA, Professor, EventOffice
// @deprecated - Use /api/gym/sessions?view=schedule instead
router.get('/schedule', authenticate, authorize(...VIEW_GYM_ROLES), getGymSchedule);

// GET /api/gym/upcoming
// Get upcoming gym sessions
// Query params: limit (optional, default 20), sessionType (optional)
// Authenticated - Student, Staff, TA, Professor, EventOffice
// @deprecated - Use /api/gym/sessions?view=upcoming instead
router.get('/upcoming', authenticate, authorize(...VIEW_GYM_ROLES), getUpcomingSessions);

// GET /api/gym/session-types
// Get all available session types
// Authenticated - Student, Staff, TA, Professor, EventOffice
router.get('/session-types', authenticate, authorize(...VIEW_GYM_ROLES), getSessionTypes);

// GET /api/gym/sessions/:sessionId
// Get a specific gym session by ID
// Authenticated - Student, Staff, TA, Professor, EventOffice
router.get('/sessions/:sessionId', authenticate, authorize(...VIEW_GYM_ROLES), getGymSessionById);

// POST /api/gym/sessions
// Create a new gym session (Event Office only)
router.post('/sessions', authenticate, authorize(ROLES.EVENT_OFFICE), createGymSession);

// PATCH /api/gym/sessions/:sessionId
// Update a gym session (Event Office only)
router.patch('/sessions/:sessionId', authenticate, authorize(ROLES.EVENT_OFFICE), updateGymSession);

// DELETE /api/gym/sessions/:sessionId
// Delete/Cancel a gym session (Event Office only)
router.delete('/sessions/:sessionId', authenticate, authorize(ROLES.EVENT_OFFICE), deleteGymSession);

// ========== GYM REGISTRATION ROUTES ==========

// GET /api/gym/registrations
// Get user's gym registrations
// Query params: page, limit, status
// Authenticated - Student, Staff, TA, Professor
router.get('/registrations', authenticate, authorize(...REGISTER_GYM_ROLES), getMyGymRegistrations);

// POST /api/gym/sessions/:sessionId/register
// Register for a gym session
// Authenticated - Student, Staff, TA, Professor
router.post('/sessions/:sessionId/register', authenticate, authorize(...REGISTER_GYM_ROLES), registerForGymSession);

// DELETE /api/gym/sessions/:sessionId/register
// Cancel gym registration
// Authenticated - Student, Staff, TA, Professor
router.delete('/sessions/:sessionId/register', authenticate, authorize(...REGISTER_GYM_ROLES), cancelGymRegistration);

// GET /api/gym/sessions/:sessionId/check
// Check if user is registered for a gym session
// Authenticated - Student, Staff, TA, Professor
router.get('/sessions/:sessionId/check', authenticate, authorize(...REGISTER_GYM_ROLES), checkGymRegistration);

// GET /api/gym/sessions/:sessionId/registrations
// Get all registrations for a gym session (Admin/EventOffice only)
// Query params: page, limit, status
router.get('/sessions/:sessionId/registrations', authenticate, authorize(...VIEW_REGISTRATIONS_ROLES), getGymSessionRegistrations);

export default router;
