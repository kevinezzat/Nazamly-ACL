/**
 * Admin-specific validation using Joi
 * Provides comprehensive schema-based validation for admin operations
 */

import Joi from 'joi';
import { SIGNUP_REQUEST_STATUS_VALUES } from '../constants/statuses.js';

/**
 * Joi schema for getting signup requests with pagination and filters
 * Query params: page, pageSize, status, search
 */
export const getSignupRequestsSchema = Joi.object({
  page: Joi.number()
    .integer()
    .min(1)
    .default(1)
    .messages({
      'number.base': 'Page must be a number',
      'number.integer': 'Page must be an integer',
      'number.min': 'Page must be greater than 0'
    }),

  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(10)
    .messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit must not exceed 100'
    }),

  status: Joi.string()
    .valid(...SIGNUP_REQUEST_STATUS_VALUES)
    .optional()
    .messages({
      'any.only': `Status must be one of: ${SIGNUP_REQUEST_STATUS_VALUES.join(', ')}`
    }),

  search: Joi.string()
    .trim()
    .optional()
    .allow('')
    .messages({
      'string.base': 'Search must be a string'
    })
});
