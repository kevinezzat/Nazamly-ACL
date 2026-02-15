import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { ROLES } from '../constants/roles.js';
import { createPollHandler, getPollsHandler, updatePollHandler, deletePollHandler } from '../controllers/pollController.js';

const router = express.Router();

/**
 * GET /api/polls
 * Get all polls with filtering and pagination
 * EventOffice sees all polls, others see only active polls they can vote on
 * All authenticated users can access this endpoint
 */
router.get('/', authenticate, getPollsHandler);

/**
 * POST /api/polls
 * Create a new poll for vendor booth selection
 * Restricted to EventOffice role only
 */
router.post('/', authenticate, authorize(ROLES.EVENT_OFFICE), createPollHandler);

/**
 * PATCH /api/polls/:id
 * Update an existing poll
 * Restricted to EventOffice role only
 */
router.patch('/:id', authenticate, authorize(ROLES.EVENT_OFFICE), updatePollHandler);

/**
 * DELETE /api/polls/:id
 * Soft delete a poll and all associated votes
 * Restricted to EventOffice role only
 */
router.delete('/:id', authenticate, authorize(ROLES.EVENT_OFFICE), deletePollHandler);

export default router;
