import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import {
  addCommentHandler,
  getEventCommentsHandler,
  getMyCommentsHandler,
  updateCommentHandler,
  deleteCommentHandler,
  getCommentByIdHandler,
  adminDeleteCommentHandler
} from '../controllers/commentController.js';
import ROLES from '../constants/roles.js';

const router = express.Router();

// Public routes - No authentication required
// Get all comments for an event
router.get(
  '/event/:eventId',
  getEventCommentsHandler
);

// Get a single comment by ID
router.get(
  '/comment/:commentId',
  getCommentByIdHandler
);

// Protected routes - Authentication required
router.use(authenticate);

// User routes (Students, Staff, TA, Professor)
const allowedRoles = [ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR];

// Admin route - Delete any comment (Requirement 18)
router.delete(
  '/admin/:commentId',
  authorize(ROLES.ADMIN),
  adminDeleteCommentHandler
);

// Get user's own comments (must be before /:eventId to avoid conflicts)
router.get(
  '/my-comments',
  authorize(...allowedRoles),
  getMyCommentsHandler
);

// Add a comment to an event
router.post(
  '/event/:eventId',
  authorize(...allowedRoles),
  addCommentHandler
);

// Update a comment
router.put(
  '/:commentId',
  authorize(...allowedRoles),
  updateCommentHandler
);

// Delete a comment
router.delete(
  '/:commentId',
  authorize(...allowedRoles),
  deleteCommentHandler
);

export default router;
