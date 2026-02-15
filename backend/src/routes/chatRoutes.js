import express from 'express';
import { getChatHistory, getChatStats } from '../controllers/chatController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validateChatParams, validateChatQuery } from '../validators/chatValidator.js';

const router = express.Router();

/**
 * Chat Routes
 * REST API endpoints for chat message history and statistics
 * All routes require authentication
 */

/**
 * @route   GET /api/chat/:eventId
 * @desc    Get chat message history for a specific event
 * @access  Private (requires authentication)
 * @params  eventId - MongoDB ObjectId of the event
 * @query   limit - Maximum number of messages to retrieve (default: 100, max: 500)
 * @returns Array of non-deleted messages sorted chronologically with sender details
 */
router.get(
  '/:eventId',
  authenticate, // Require JWT authentication
  validateChatParams, // Validate eventId format
  validateChatQuery, // Validate query parameters
  getChatHistory // Controller function
);

/**
 * @route   GET /api/chat/:eventId/stats
 * @desc    Get chat statistics for a specific event
 * @access  Private (requires authentication)
 * @params  eventId - MongoDB ObjectId of the event
 * @returns Statistics including message count, participant count, last message timestamp
 */
router.get(
  '/:eventId/stats',
  authenticate, // Require JWT authentication
  validateChatParams, // Validate eventId format
  getChatStats // Controller function
);

export default router;
