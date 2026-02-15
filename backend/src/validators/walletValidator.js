import Joi from 'joi';

/**
 * Validation schema for wallet transactions query parameters
 */
export const walletTransactionsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  type: Joi.string().valid('PAYMENT', 'REFUND').optional()
});
