import Joi from 'joi';

// Event ID parameter validation
export const eventIdParamSchema = Joi.object({
  eventId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
    .messages({
      'string.pattern.base': 'Invalid event ID format',
      'any.required': 'Event ID is required'
    })
});

// Get favorites query parameters
export const getFavoritesQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  type: Joi.string().valid('Workshop', 'Trip', 'Bazaar', 'Conference', 'GymSession').optional(),
  status: Joi.string().valid('Pending', 'Published', 'Cancelled', 'Rejected').optional()
});
