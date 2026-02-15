/**
 * Court validators
 * Joi validation schemas for court-related requests
 */

import Joi from 'joi';
import { VALID_START_TIMES } from '../constants/universitySchedule.js';

/**
 * Schema for validating GET /api/courts query parameters
 */
export const getAvailableCourtsSchema = Joi.object({
  type: Joi.string()
    .valid('Basketball', 'Tennis', 'Football')
    .optional()
    .messages({
      'any.only': 'Type must be one of: Basketball, Tennis, Football'
    }),
  
  status: Joi.string()
    .valid('Active', 'Maintenance', 'Closed')
    .optional()
    .messages({
      'any.only': 'Status must be one of: Active, Maintenance, Closed'
    }),
  
  page: Joi.number()
    .integer()
    .min(1)
    .default(1)
    .optional()
    .messages({
      'number.base': 'Page must be a number',
      'number.integer': 'Page must be an integer',
      'number.min': 'Page must be at least 1'
    }),
  
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(10)
    .optional()
    .messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100'
    })
});

/**
 * Schema for validating GET /api/courts/:courtId/available-slots query parameters
 */
export const getAvailableSlotsSchema = Joi.object({
  date: Joi.date()
    .iso()
    .required()
    .messages({
      'any.required': 'Date is required',
      'date.base': 'Date must be a valid date',
      'date.format': 'Date must be in ISO format (YYYY-MM-DD)'
    })
});

/**
 * Schema for validating POST /api/courts/:courtId/reserve request body
 */
export const createReservationSchema = Joi.object({
  date: Joi.date()
    .iso()
    .min('now')
    .required()
    .messages({
      'any.required': 'Date is required',
      'date.base': 'Date must be a valid date',
      'date.format': 'Date must be in ISO format (YYYY-MM-DD)',
      'date.min': 'Cannot book reservations in the past'
    }),
  
  startTime: Joi.string()
    .valid(...VALID_START_TIMES)
    .required()
    .messages({
      'any.required': 'Start time is required',
      'any.only': `Start time must be one of the university time slots: ${VALID_START_TIMES.join(', ')}`
    })
});
