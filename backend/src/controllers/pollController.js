import { createPollSchema, pollsQuerySchema, updatePollSchema } from '../validators/pollValidator.js';
import { createPoll, getAllPolls, updatePoll, deletePoll } from '../services/pollService.js';

/**
 * GET /api/polls
 * Retrieves polls with filtering and pagination
 * EventOffice sees all polls, others see only active polls they can vote on
 * 
 * Query Parameters:
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 10, max: 100)
 * - status: Filter by status (draft/active/closed) - EventOffice only
 * - createdBy: Filter by creator user ID
 * - votingStartFrom/To: Filter by voting start date range
 * - votingEndFrom/To: Filter by voting end date range
 * - eventStartFrom/To: Filter by event start date range
 * - eventEndFrom/To: Filter by event end date range
 * - search: Search in poll title
 * - sortBy: Sort field (default: createdAt)
 * - sortOrder: asc/desc (default: desc - newest first)
 * 
 * @returns {200} Polls array with pagination and vote info
 * @returns {400} Validation error
 * @returns {401} Unauthorized
 * @returns {500} Server error
 */
export const getPollsHandler = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = pollsQuerySchema.validate(req.query, {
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

    // Get polls with filters and user context
    const result = await getAllPolls(value, req.user);

    return res.status(200).json(result);

  } catch (err) {
    console.error('Error fetching polls:', err);
    return res.status(500).json({
      message: 'Failed to fetch polls',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

/**
 * POST /api/polls
 * Creates a new poll for vendor booth selection
 * Restricted to EventOffice role only
 * 
 * Request Body:
 * - title: Poll title (required)
 * - description: Poll description (optional)
 * - eventDuration: { startDate, endDate } (required)
 * - votingPeriod: { startDate, endDate } (optional)
 * - options: Array of BoothApplication IDs (required, min 2)
 * - status: 'draft' or 'active' (optional, defaults to 'draft')
 * - allowedVoters: Array of role strings (required)
 * 
 * @returns {201} Created poll object
 * @returns {400} Validation error
 * @returns {403} Forbidden (not EventOffice role)
 * @returns {500} Server error
 */
export const createPollHandler = async (req, res) => {
  try {
    // Validate request body using Joi schema
    const { error, value } = createPollSchema.validate(req.body, { 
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

    // Create the poll using the service
    // Pass the authenticated user's ID from req.user
    const poll = await createPoll(value, req.user._id);

    // Return the created poll with 201 status
    return res.status(201).json({
      message: 'Poll created successfully',
      poll
    });

  } catch (err) {
    console.error('Error creating poll:', err);

    // Handle specific error types
    if (err.message.includes('not found') || err.message.includes('invalid')) {
      return res.status(400).json({ 
        message: err.message 
      });
    }

    if (err.message.includes('pending status')) {
      return res.status(400).json({ 
        message: err.message 
      });
    }

    // Handle mongoose validation errors
    if (err.name === 'ValidationError') {
      const errorMessages = Object.values(err.errors).map(e => e.message).join(', ');
      return res.status(400).json({ 
        message: 'Validation error', 
        errors: errorMessages 
      });
    }

    // Generic server error
    return res.status(500).json({ 
      message: 'Failed to create poll',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

/**
 * DELETE /api/polls/:id
 * Soft deletes a poll and all associated votes
 * Restricted to EventOffice role only
 * 
 * Path Parameters:
 * - id: Poll ID (MongoDB ObjectId)
 * 
 * Behavior:
 * - Soft deletes the poll (sets deletedAt timestamp)
 * - Deletes all votes associated with the poll (cascade delete)
 * - Can delete polls in any status (draft/active/closed)
 * - Can delete polls with votes already cast
 * - Booth applications referenced in poll remain untouched
 * 
 * @returns {200} Success message with deleted poll info
 * @returns {400} Invalid poll ID format or already deleted
 * @returns {403} Forbidden (not EventOffice role)
 * @returns {404} Poll not found
 * @returns {500} Server error
 */
export const deletePollHandler = async (req, res) => {
  try {
    const { id } = req.params;

    // Delete the poll using the service
    const result = await deletePoll(id);

    return res.status(200).json(result);

  } catch (err) {
    console.error('Error deleting poll:', err);

    // Handle specific error types
    if (err.message.includes('Invalid poll ID')) {
      return res.status(400).json({ message: err.message });
    }

    if (err.message.includes('Poll not found')) {
      return res.status(404).json({ message: err.message });
    }

    if (err.message.includes('already deleted')) {
      return res.status(400).json({ message: err.message });
    }

    // Generic server error
    return res.status(500).json({
      message: 'Failed to delete poll',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

/**
 * PATCH /api/polls/:id
 * Updates an existing poll
 * Restricted to EventOffice role only
 * 
 * Path Parameters:
 * - id: Poll ID (MongoDB ObjectId)
 * 
 * Request Body (all fields optional):
 * - title: Poll title
 * - description: Poll description
 * - eventDuration: { startDate, endDate }
 * - votingPeriod: { startDate, endDate }
 * - options: Array of BoothApplication IDs
 * - status: 'draft', 'active', or 'closed'
 * - allowedVoters: Array of role strings
 * 
 * Restrictions:
 * - Closed polls cannot be modified
 * - Cannot change options/allowedVoters after votes are cast
 * - Status transitions: draft → active → closed only
 * - Closing a poll caches the final vote results
 * 
 * @returns {200} Updated poll object
 * @returns {400} Validation error or invalid state transition
 * @returns {403} Forbidden (not EventOffice role)
 * @returns {404} Poll not found
 * @returns {500} Server error
 */
export const updatePollHandler = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate request body using Joi schema
    const { error, value } = updatePollSchema.validate(req.body, {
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

    // Update the poll using the service
    const poll = await updatePoll(id, value);

    return res.status(200).json({
      message: 'Poll updated successfully',
      poll
    });

  } catch (err) {
    console.error('Error updating poll:', err);

    // Handle specific error types
    if (err.message.includes('Invalid poll ID')) {
      return res.status(400).json({ message: err.message });
    }

    if (err.message.includes('Poll not found')) {
      return res.status(404).json({ message: err.message });
    }

    if (err.message.includes('Closed polls cannot') ||
        err.message.includes('Cannot change') ||
        err.message.includes('Invalid status transition') ||
        err.message.includes('not found') ||
        err.message.includes('pending status')) {
      return res.status(400).json({ message: err.message });
    }

    // Handle mongoose validation errors
    if (err.name === 'ValidationError') {
      const errorMessages = Object.values(err.errors).map(e => e.message).join(', ');
      return res.status(400).json({
        message: 'Validation error',
        errors: errorMessages
      });
    }

    // Generic server error
    return res.status(500).json({
      message: 'Failed to update poll',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};
