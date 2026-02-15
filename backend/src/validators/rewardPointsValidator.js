import Joi from 'joi';

/**
 * Validation schema for getting reward points history
 */
export const getHistorySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  type: Joi.string().valid('earn', 'redeem', '').optional().allow(''),
  category: Joi.string().valid('event', 'workshop', 'gym', 'court', 'wallet_credit', 'discount_coupon', 'special_reward', '').optional().allow(''),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional()
});

/**
 * Validation schema for redeeming points
 */
export const redeemPointsSchema = Joi.object({
  points: Joi.number().integer().min(1).required()
    .messages({
      'number.base': 'Points must be a number',
      'number.min': 'Points must be at least 1',
      'any.required': 'Points are required'
    }),
  redemptionType: Joi.string().valid('wallet_credit', 'discount_coupon', 'special_reward').required()
    .messages({
      'any.only': 'Invalid redemption type. Must be: wallet_credit, discount_coupon, or special_reward',
      'any.required': 'Redemption type is required'
    }),
  description: Joi.string().max(500).optional()
    .messages({
      'string.max': 'Description cannot exceed 500 characters'
    })
});

/**
 * Validation schema for manually awarding points (Admin only)
 */
export const awardPointsSchema = Joi.object({
  userId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
    .messages({
      'string.pattern.base': 'Invalid user ID format',
      'any.required': 'User ID is required'
    }),
  points: Joi.number().integer().min(1).required()
    .messages({
      'number.base': 'Points must be a number',
      'number.min': 'Points must be at least 1',
      'any.required': 'Points are required'
    }),
  category: Joi.string().valid('event', 'workshop', 'gym', 'court').required()
    .messages({
      'any.only': 'Invalid category',
      'any.required': 'Category is required'
    }),
  description: Joi.string().min(5).max(500).required()
    .messages({
      'string.min': 'Description must be at least 5 characters',
      'string.max': 'Description cannot exceed 500 characters',
      'any.required': 'Description is required'
    })
});
