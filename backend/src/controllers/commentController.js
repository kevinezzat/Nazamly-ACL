import * as commentService from '../services/commentService.js';
import {
  createCommentSchema,
  updateCommentSchema,
  getCommentsQuerySchema,
  commentIdParamSchema,
  eventIdParamSchema
} from '../validators/commentValidator.js';

/**
 * Add a comment to an event
 * POST /api/comments/:eventId
 * Allowed roles: Student, Staff, TA, Professor
 */
export const addCommentHandler = async (req, res) => {
  try {
    // Validate event ID
    const { error: paramError } = eventIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    // Validate request body
    const { error, value } = createCommentSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const { eventId } = req.params;
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const { comment } = value;

    const createdComment = await commentService.addComment(eventId, userId, comment);

    res.status(201).json({
      message: 'Comment added successfully',
      comment: createdComment
    });
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(error.message.includes('not found') ? 404 : 400).json({ 
      message: error.message 
    });
  }
};

/**
 * Get all comments for an event (public)
 * GET /api/comments/:eventId
 * No authentication required
 */
export const getEventCommentsHandler = async (req, res) => {
  try {
    // Validate event ID
    const { error: paramError } = eventIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    // Validate query parameters
    const { error, value } = getCommentsQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({ 
        message: 'Invalid query parameters',
        errors: error.details.map(d => d.message)
      });
    }

    const { eventId } = req.params;

    const result = await commentService.getEventComments(eventId, value);

    res.status(200).json({
      message: 'Comments retrieved successfully',
      data: result.comments,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ message: 'Server error while fetching comments' });
  }
};

/**
 * Get user's own comments
 * GET /api/comments/my-comments
 * Allowed roles: Student, Staff, TA, Professor
 */
export const getMyCommentsHandler = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = getCommentsQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({ 
        message: 'Invalid query parameters',
        errors: error.details.map(d => d.message)
      });
    }

    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const result = await commentService.getUserComments(userId, value);

    res.status(200).json({
      message: 'Comments retrieved successfully',
      data: result.comments,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error fetching user comments:', error);
    res.status(500).json({ message: 'Server error while fetching comments' });
  }
};

/**
 * Update a comment
 * PUT /api/comments/:commentId
 * Allowed roles: Student, Staff, TA, Professor (only their own comments)
 */
export const updateCommentHandler = async (req, res) => {
  try {
    // Validate comment ID
    const { error: paramError } = commentIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    // Validate request body
    const { error, value } = updateCommentSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const { commentId } = req.params;
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const { comment } = value;

    const updatedComment = await commentService.updateComment(commentId, userId, comment);

    res.status(200).json({
      message: 'Comment updated successfully',
      comment: updatedComment
    });
  } catch (error) {
    console.error('Error updating comment:', error);
    res.status(error.message.includes('not found') ? 404 : 400).json({ 
      message: error.message 
    });
  }
};

/**
 * Delete a comment
 * DELETE /api/comments/:commentId
 * Allowed roles: Student, Staff, TA, Professor (only their own comments)
 */
export const deleteCommentHandler = async (req, res) => {
  try {
    // Validate comment ID
    const { error: paramError } = commentIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    const { commentId } = req.params;
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const result = await commentService.deleteComment(commentId, userId);

    res.status(200).json(result);
  } catch (error) {
    console.error('Error deleting comment:', error);
    res.status(error.message.includes('not found') ? 404 : 400).json({ 
      message: error.message 
    });
  }
};

/**
 * Get a single comment by ID
 * GET /api/comments/comment/:commentId
 * No authentication required
 */
export const getCommentByIdHandler = async (req, res) => {
  try {
    // Validate comment ID
    const { error: paramError } = commentIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    const { commentId } = req.params;

    const comment = await commentService.getCommentById(commentId);

    res.status(200).json({
      message: 'Comment retrieved successfully',
      comment
    });
  } catch (error) {
    console.error('Error fetching comment:', error);
    res.status(error.message.includes('not found') ? 404 : 500).json({ 
      message: error.message 
    });
  }
};

/**
 * Admin delete any comment (Requirement 18)
 * DELETE /api/comments/admin/:commentId
 * Allowed roles: Admin only
 */
export const adminDeleteCommentHandler = async (req, res) => {
  try {
    // Validate comment ID
    const { error: paramError } = commentIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    const { commentId } = req.params;

    const result = await commentService.adminDeleteComment(commentId);

    res.status(200).json(result);
  } catch (error) {
    console.error('Error deleting comment (admin):', error);
    res.status(error.message.includes('not found') ? 404 : 400).json({ 
      message: error.message 
    });
  }
};
