/**
 * Admin routes
 * Handles routes for admin operations
 */

import express from 'express';
import { createAdminUser, deleteAdminUser, getSignupRequests, verifySignupRequest, changeVendorApplicationStatus, blockUserHandler, unblockUserHandler, getAllVendorDocuments, getAllBoothApplicationDocuments } from '../controllers/adminController.js';
import { getAllEventsHandler } from '../controllers/eventsController.js';
import { getVendorParticipationRequests } from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

// GET /api/admin/signup-requests
// Get signup requests with pagination and filters
// Query params: page, pageSize, status, search
// Only accessible by admin users
router.get('/signup-requests', authenticate, authorize(ROLES.ADMIN), getSignupRequests);

// GET /api/admin/vendor-applications
// List vendor booth/bazaar participation requests (admin view)
// Query params: page, limit, status, type
// Allow both Admin and EventOffice to view vendor applications
router.get('/vendor-applications', authenticate, authorize(ROLES.ADMIN, ROLES.EVENT_OFFICE), getVendorParticipationRequests);

// PATCH /api/admin/vendor-applications/:id/status
// Change the status of a vendor application (approve/reject)
// Allow both Admin and EventOffice to change application status
router.patch('/vendor-applications/:id/status', authenticate, authorize(ROLES.ADMIN, ROLES.EVENT_OFFICE), changeVendorApplicationStatus);

// PATCH /api/admin/signup-requests/:id
// Verify a signup request (approve/reject), send verification email if approved
// Body: { status: 'approved'|'rejected', assignedRole: 'Student'|'Professor' (required if approved) }
// Only accessible by admin users
router.patch('/signup-requests/:id', authenticate, authorize(ROLES.ADMIN), verifySignupRequest);

// POST /api/admin/administrators
// Create admin or event office user
// Only accessible by admin users
router.post('/administrators', authenticate, authorize(ROLES.ADMIN), createAdminUser);

// PATCH /api/admin/users/:userId/block
// Block a user (Requirement 19)
// Only accessible by admin users
router.patch('/users/:userId/block', authenticate, authorize(ROLES.ADMIN), blockUserHandler);

// PATCH /api/admin/users/:userId/unblock
// Unblock a user (Requirement 19)
// Only accessible by admin users
router.patch('/users/:userId/unblock', authenticate, authorize(ROLES.ADMIN), unblockUserHandler);

// GET /api/admin/documents/vendors
// Get all vendor documents for viewing/downloading (Requirement 76)
// Only accessible by admin and event office users
router.get('/documents/vendors', authenticate, authorize(ROLES.ADMIN, ROLES.EVENT_OFFICE), getAllVendorDocuments);

// GET /api/admin/documents/booth-applications
// Get all booth application documents for viewing/downloading (Requirement 76)
// Only accessible by admin and event office users
router.get('/documents/booth-applications', authenticate, authorize(ROLES.ADMIN, ROLES.EVENT_OFFICE), getAllBoothApplicationDocuments);

// GET /api/admin/events
// Proxy to the public /api/events handler so Admin (and EventOffice) can fetch events
// This returns the same shape as GET /api/events and supports the same query params.
router.get('/events', authenticate, authorize(ROLES.ADMIN, ROLES.EVENT_OFFICE), getAllEventsHandler);

// DELETE /api/admin/:userId
// Delete admin or event office user
// Only accessible by admin users
router.delete('/:userId', authenticate, authorize(ROLES.ADMIN), deleteAdminUser);

export default router;
