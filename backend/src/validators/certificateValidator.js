import Joi from 'joi';

// Event ID parameter validation
export const eventIdParamSchema = Joi.object({
  eventId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
    .messages({
      'string.empty': 'Event ID is required',
      'string.pattern.base': 'Invalid event ID format - must be a valid MongoDB ObjectId'
    })
});

// Generate certificate body validation
export const generateCertificateBodySchema = Joi.object({
  userId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
    .messages({
      'string.empty': 'User ID is required',
      'string.pattern.base': 'Invalid user ID format - must be a valid MongoDB ObjectId'
    })
});
