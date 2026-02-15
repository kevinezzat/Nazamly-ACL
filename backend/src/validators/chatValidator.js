import Joi from 'joi';

/**
 * Joi Validation Schemas for Chat API
 * Ensures MongoDB ObjectId format and proper data validation
 */

/**
 * Validate eventId parameter for chat history endpoint
 * Ensures it's a valid MongoDB ObjectId (24-character hex string)
 */
export const getChatHistoryValidator = Joi.object({
  eventId: Joi.string()
    .length(24)
    .hex()
    .required()
    .messages({
      'string.length': 'Event ID must be 24 characters long',
      'string.hex': 'Event ID must be a valid hexadecimal string',
      'any.required': 'Event ID is required',
    }),
});

/**
 * Validate optional query parameters for chat history
 * - limit: Number of messages to retrieve (default: 100, max: 500)
 */
export const getChatHistoryQueryValidator = Joi.object({
  limit: Joi.number()
    .integer()
    .min(1)
    .max(500)
    .default(100)
    .messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 500',
    }),
});

/**
 * Middleware function to validate eventId parameter
 * Usage: router.get('/chat/:eventId', validateChatParams, getChatHistory)
 */
export const validateChatParams = (req, res, next) => {
  const { error } = getChatHistoryValidator.validate(req.params);

  if (error) {
    return res.status(400).json({
      message: 'Validation error',
      details: error.details[0].message,
    });
  }

  next();
};

/**
 * Middleware function to validate query parameters
 * Usage: router.get('/chat/:eventId', validateChatQuery, getChatHistory)
 */
export const validateChatQuery = (req, res, next) => {
  const { error, value } = getChatHistoryQueryValidator.validate(req.query);

  if (error) {
    return res.status(400).json({
      message: 'Validation error',
      details: error.details[0].message,
    });
  }

  // Update query parameters with validated values (cannot reassign req.query directly)
  Object.keys(value).forEach(key => {
    req.query[key] = value[key];
  });
  
  next();
};
