import Joi from 'joi';

/**
 * Validator for event ID parameter
 */
export const eventIdParamSchema = Joi.object({
  eventId: Joi.string()
    .required()
    .regex(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'Invalid event ID format',
      'any.required': 'Event ID is required'
    })
});

/**
 * Validator for pagination query parameters
 */
export const getWaitlistQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10)
});
