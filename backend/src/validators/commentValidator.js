import Joi from 'joi';

// Create a comment
export const createCommentSchema = Joi.object({
  comment: Joi.string().trim().min(1).max(2000).required()
    .messages({
      'string.empty': 'Comment cannot be empty',
      'string.min': 'Comment must be at least 1 character',
      'string.max': 'Comment must not exceed 2000 characters',
      'any.required': 'Comment is required'
    })
});

// Update a comment
export const updateCommentSchema = Joi.object({
  comment: Joi.string().trim().min(1).max(2000).required()
    .messages({
      'string.empty': 'Comment cannot be empty',
      'string.min': 'Comment must be at least 1 character',
      'string.max': 'Comment must not exceed 2000 characters',
      'any.required': 'Comment is required'
    })
});

// Get comments query parameters
export const getCommentsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc')
});

// Comment ID parameter validation
export const commentIdParamSchema = Joi.object({
  commentId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
    .messages({
      'string.pattern.base': 'Invalid comment ID format',
      'any.required': 'Comment ID is required'
    })
});

// Event ID parameter validation
export const eventIdParamSchema = Joi.object({
  eventId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
    .messages({
      'string.pattern.base': 'Invalid event ID format',
      'any.required': 'Event ID is required'
    })
});
