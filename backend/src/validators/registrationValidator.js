import Joi from 'joi';

// Register for an event
export const registerForEventSchema = Joi.object({
  firstName: Joi.string().trim().min(2).max(50).required()
    .messages({
      'string.empty': 'First name is required',
      'string.min': 'First name must be at least 2 characters',
      'string.max': 'First name must not exceed 50 characters'
    }),
  lastName: Joi.string().trim().min(2).max(50).required()
    .messages({
      'string.empty': 'Last name is required',
      'string.min': 'Last name must be at least 2 characters',
      'string.max': 'Last name must not exceed 50 characters'
    }),
  email: Joi.string().email().required()
    .messages({
      'string.empty': 'Email is required',
      'string.email': 'Please provide a valid email address'
    }),
  universityId: Joi.string().trim().required()
    .messages({
      'string.empty': 'University ID is required'
    }),
  // Payment fields (optional - required only for paid events)
  paymentMethod: Joi.string().valid('Wallet', 'Card').optional()
    .messages({
      'any.only': 'Payment method must be either Wallet or Card'
    }),
  paymentIntentId: Joi.string().optional()
    .messages({
      'string.base': 'Payment intent ID must be a string'
    })
});

// Get registrations query parameters
export const getRegistrationsQuerySchema = Joi.object({
  eventId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).optional()
    .messages({
      'string.pattern.base': 'Invalid event ID format'
    }),
  status: Joi.string().valid('Registered', 'Cancelled', 'Attended', 'NoShow').optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10)
});

// Event ID parameter validation
export const eventIdParamSchema = Joi.object({
  eventId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
    .messages({
      'string.pattern.base': 'Invalid event ID format',
      'any.required': 'Event ID is required'
    })
});

// Rate an event
export const rateEventSchema = Joi.object({
  rating: Joi.number().integer().min(1).max(5).required()
    .messages({
      'number.base': 'Rating must be a number',
      'number.min': 'Rating must be at least 1',
      'number.max': 'Rating must be at most 5',
      'any.required': 'Rating is required'
    }),
  review: Joi.string().trim().max(1000).optional().allow('', null)
    .messages({
      'string.max': 'Review must not exceed 1000 characters'
    })
});
