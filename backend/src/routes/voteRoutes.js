import express from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import { castVoteHandler } from '../controllers/voteController.js';

const router = express.Router();

/**
 * POST /api/votes
 * Cast a vote or update an existing vote
 * All authenticated users can access (subject to poll's allowedVoters)
 */
router.post('/', authenticate, castVoteHandler);

export default router;
