import { castVoteSchema } from '../validators/voteValidator.js';
import { castVote } from '../services/voteService.js';

/**
 * POST /api/votes
 * Casts a vote or updates an existing vote
 * Accessible to all authenticated users (if their role is in allowedVoters)
 * 
 * Request Body:
 * - poll: Poll ID (required)
 * - votedForApplication: Application ID to vote for (required)
 * 
 * Validation:
 * - Poll must exist and be active
 * - User's role must be in poll's allowedVoters
 * - Current time must be within voting period (if set)
 * - Application must be one of the poll's options
 * 
 * Vote Change:
 * - If user has already voted, updates their vote
 * - If user hasn't voted yet, creates a new vote
 * 
 * @returns {201} Vote cast successfully (new vote)
 * @returns {200} Vote updated successfully (changed vote)
 * @returns {400} Validation error
 * @returns {401} Unauthorized
 * @returns {403} Forbidden (role not allowed to vote)
 * @returns {404} Poll not found
 * @returns {500} Server error
 */
export const castVoteHandler = async (req, res) => {
  try {
    // Validate request body
    const { error, value } = castVoteSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errorMessages = error.details.map(detail => detail.message).join(', ');
      return res.status(400).json({
        message: 'Validation error',
        errors: errorMessages
      });
    }

    const { poll, votedForApplication } = value;

    // Cast or update the vote
    const result = await castVote(poll, votedForApplication, req.user);

    // Return 201 for new vote, 200 for updated vote
    const statusCode = result.isUpdate ? 200 : 201;

    return res.status(statusCode).json({
      message: result.message,
      vote: result.vote
    });

  } catch (err) {
    console.error('Error casting vote:', err);

    // Handle specific error types
    if (err.message.includes('Invalid') && err.message.includes('format')) {
      return res.status(400).json({ message: err.message });
    }

    if (err.message.includes('Poll not found')) {
      return res.status(404).json({ message: err.message });
    }

    if (err.message.includes('not allowed to vote') ||
        err.message.includes('Cannot vote on') ||
        err.message.includes('not started') ||
        err.message.includes('has ended') ||
        err.message.includes('not a valid option')) {
      return res.status(403).json({ message: err.message });
    }

    // Handle mongoose duplicate key error (shouldn't happen with upsert logic, but just in case)
    if (err.code === 11000) {
      return res.status(409).json({
        message: 'You have already voted on this poll. Please refresh and try again.'
      });
    }

    // Generic server error
    return res.status(500).json({
      message: 'Failed to cast vote',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};
