import Joi from 'joi';

/**
 * Validate MongoDB ObjectId in params
 */
export const eventIdParamSchema = Joi.object({
  eventId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'Invalid event ID format',
      'any.required': 'Event ID is required'
    })
});

/**
 * Validate finalize Stripe payment request
 */
export const finalizeStripePaymentSchema = Joi.object({
  paymentIntentId: Joi.string()
    .required()
    .regex(/^pi_/)
    .messages({
      'string.pattern.base': 'Must be a valid Stripe payment intent ID (starts with pi_)',
      'any.required': 'Payment intent ID is required'
    })
});

/**
 * Validate wallet transactions query parameters
 */
export const walletTransactionsQuerySchema = Joi.object({
  page: Joi.number()
    .integer()
    .min(1)
    .default(1)
    .messages({
      'number.base': 'Page must be a number',
      'number.min': 'Page must be at least 1'
    }),
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(20)
    .messages({
      'number.base': 'Limit must be a number',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100'
    }),
  type: Joi.string()
    .valid('PAYMENT', 'REFUND', 'DEPOSIT')
    .optional()
    .messages({
      'any.only': 'Type must be one of: PAYMENT, REFUND, DEPOSIT'
    })
});
