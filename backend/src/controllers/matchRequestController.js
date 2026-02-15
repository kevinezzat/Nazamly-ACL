import {
  createMatchRequest,
  getMatchRequests,
  getUserMatchRequests,
  cancelMatchRequest,
  deleteMatchRequest,
  joinMatchRequest
} from '../services/matchRequestService.js';
import {
  validateCreateMatchRequest,
  validateMatchRequestFilters
} from '../validators/matchRequestValidator.js';

/**
 * POST /api/match-requests
 * Create a new match request
 */
export const createMatchRequestHandler = async (req, res) => {
  try {
    // Validate request body
    const validationResult = validateCreateMatchRequest(req.body);
    
    if (!validationResult.isValid) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: validationResult.errors
      });
    }
    
    const userId = req.user._id;
    const matchRequest = await createMatchRequest(userId, validationResult.sanitizedData);
    
    return res.status(201).json({
      message: 'Match request created successfully',
      data: matchRequest
    });
  } catch (error) {
    console.error('Error creating match request:', error);
    
    if (error.message.includes('not found') || 
        error.message.includes('already have') ||
        error.message.includes('past dates') ||
        error.message.includes('matches sport')) {
      return res.status(400).json({
        message: error.message
      });
    }
    
    return res.status(500).json({
      message: 'Internal server error while creating match request'
    });
  }
};

/**
 * GET /api/match-requests
 * Get all active match requests with filters
 */
export const getMatchRequestsHandler = async (req, res) => {
  try {
    // Validate query parameters
    const validationResult = validateMatchRequestFilters(req.query);
    
    if (!validationResult.isValid) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: validationResult.errors
      });
    }
    
    const result = await getMatchRequests(validationResult.sanitizedData);
    
    return res.status(200).json({
      message: 'Match requests retrieved successfully',
      data: result.requests,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error getting match requests:', error);
    
    return res.status(500).json({
      message: 'Internal server error while retrieving match requests'
    });
  }
};

/**
 * GET /api/match-requests/my-requests
 * Get user's own match requests
 */
export const getMyMatchRequestsHandler = async (req, res) => {
  try {
    const userId = req.user._id;
    const { status, page, limit } = req.query;
    
    const result = await getUserMatchRequests(userId, {
      status,
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20
    });
    
    return res.status(200).json({
      message: 'Your match requests retrieved successfully',
      data: result.requests,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error getting user match requests:', error);
    
    return res.status(500).json({
      message: 'Internal server error while retrieving your match requests'
    });
  }
};

/**
 * PATCH /api/match-requests/:requestId/cancel
 * Cancel a match request
 */
export const cancelMatchRequestHandler = async (req, res) => {
  try {
    const { requestId } = req.params;
    const userId = req.user._id;
    
    // Validate requestId format
    if (!/^[0-9a-fA-F]{24}$/.test(requestId)) {
      return res.status(400).json({
        message: 'Invalid request ID format'
      });
    }
    
    const matchRequest = await cancelMatchRequest(requestId, userId);
    
    return res.status(200).json({
      message: 'Match request cancelled successfully',
      data: matchRequest
    });
  } catch (error) {
    console.error('Error cancelling match request:', error);
    
    if (error.message.includes('not found')) {
      return res.status(404).json({
        message: error.message
      });
    }
    
    if (error.message.includes('can only cancel') || 
        error.message.includes('already cancelled')) {
      return res.status(400).json({
        message: error.message
      });
    }
    
    return res.status(500).json({
      message: 'Internal server error while cancelling match request'
    });
  }
};

/**
 * DELETE /api/match-requests/:requestId
 * Delete a match request
 */
export const deleteMatchRequestHandler = async (req, res) => {
  try {
    const { requestId } = req.params;
    const userId = req.user._id;
    
    // Validate requestId format
    if (!/^[0-9a-fA-F]{24}$/.test(requestId)) {
      return res.status(400).json({
        message: 'Invalid request ID format'
      });
    }
    
    const result = await deleteMatchRequest(requestId, userId);
    
    return res.status(200).json(result);
  } catch (error) {
    console.error('Error deleting match request:', error);
    
    if (error.message.includes('not found')) {
      return res.status(404).json({
        message: error.message
      });
    }
    
    if (error.message.includes('can only delete')) {
      return res.status(403).json({
        message: error.message
      });
    }
    
    return res.status(500).json({
      message: 'Internal server error while deleting match request'
    });
  }
};

/**
 * POST /api/match-requests/:id/join
 * Join a match request
 */
export const joinMatchRequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const result = await joinMatchRequest(id, userId);

    return res.status(200).json({
      message: 'Joined match request successfully',
      data: result
    });
  } catch (error) {
    console.error('Error joining match request:', error);
    
    if (error.message.includes('not found')) {
      return res.status(404).json({
        message: error.message
      });
    }

    if (error.message.includes('full') || error.message.includes('already joined') || error.message.includes('own request')) {
      return res.status(400).json({
        message: error.message
      });
    }

    return res.status(500).json({
      message: 'Internal server error while joining match request'
    });
  }
};
