/**
 * Gym validators
 * Joi validation schemas for gym-related requests
 */

import Joi from 'joi';

/**
 * Schema for validating GET /api/gym/schedule query parameters
 */
export const getGymScheduleSchema = Joi.object({
  month: Joi.number()
    .integer()
    .min(1)
    .max(12)
    .required()
    .messages({
      'any.required': 'Month is required',
      'number.base': 'Month must be a number',
      'number.integer': 'Month must be an integer',
      'number.min': 'Month must be between 1 and 12',
      'number.max': 'Month must be between 1 and 12'
    }),
  
  year: Joi.number()
    .integer()
    .min(2020)
    .max(2100)
    .required()
    .messages({
      'any.required': 'Year is required',
      'number.base': 'Year must be a number',
      'number.integer': 'Year must be an integer',
      'number.min': 'Year must be between 2020 and 2100',
      'number.max': 'Year must be between 2020 and 2100'
    }),
  
  sessionType: Joi.string()
    .trim()
    .optional()
    .messages({
      'string.base': 'Session type must be a string'
    }),
  
  status: Joi.string()
    .valid('Pending', 'Published', 'Cancelled', 'Rejected')
    .default('Published')
    .optional()
    .messages({
      'any.only': 'Status must be one of: Pending, Published, Cancelled, Rejected'
    })
});

/**
 * Schema for validating GET /api/gym/upcoming query parameters
 */
export const getUpcomingSessionsSchema = Joi.object({
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(20)
    .optional()
    .messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100'
    }),
  
  sessionType: Joi.string()
    .trim()
    .optional()
    .messages({
      'string.base': 'Session type must be a string'
    })
});

/**
 * Schema for validating POST /api/gym/sessions body
 */
export const createGymSessionSchema = Joi.object({
  date: Joi.date().iso().required().messages({
    'any.required': 'date is required',
    'date.base': 'date must be a valid date',
    'date.format': 'date must be an ISO date string'
  }),
  durationMinutes: Joi.number().integer().min(15).max(6 * 60).required().messages({
    'any.required': 'durationMinutes is required',
    'number.base': 'durationMinutes must be a number',
    'number.integer': 'durationMinutes must be an integer',
    'number.min': 'durationMinutes must be at least 15',
    'number.max': 'durationMinutes cannot exceed 360'
  }),
  type: Joi.string().valid('yoga', 'pilates', 'aerobics', 'zumba', 'cross circuit', 'kick-boxing').required().messages({
    'any.required': 'type is required',
    'any.only': 'type must be one of: yoga, pilates, aerobics, zumba, cross circuit, kick-boxing'
  }),
  maxParticipants: Joi.number().integer().min(0).default(0).messages({
    'number.base': 'maxParticipants must be a number',
    'number.integer': 'maxParticipants must be an integer',
    'number.min': 'maxParticipants cannot be negative'
  })
});

/**
 * Schema for validating GET /api/gym/sessions query parameters
 * Consolidates schedule and upcoming views into a single flexible endpoint
 */
export const getGymSessionsSchema = Joi.object({
  view: Joi.string()
    .valid('schedule', 'upcoming')
    .default('upcoming')
    .optional()
    .messages({
      'any.only': 'View must be either "schedule" or "upcoming"',
      'string.base': 'View must be a string'
    }),
  
  // For schedule view
  month: Joi.number()
    .integer()
    .min(1)
    .max(12)
    .when('view', {
      is: 'schedule',
      then: Joi.required(),
      otherwise: Joi.optional()
    })
    .messages({
      'any.required': 'Month is required for schedule view',
      'number.base': 'Month must be a number',
      'number.integer': 'Month must be an integer',
      'number.min': 'Month must be between 1 and 12',
      'number.max': 'Month must be between 1 and 12'
    }),
  
  year: Joi.number()
    .integer()
    .min(2020)
    .max(2100)
    .when('view', {
      is: 'schedule',
      then: Joi.required(),
      otherwise: Joi.optional()
    })
    .messages({
      'any.required': 'Year is required for schedule view',
      'number.base': 'Year must be a number',
      'number.integer': 'Year must be an integer',
      'number.min': 'Year must be between 2020 and 2100',
      'number.max': 'Year must be between 2020 and 2100'
    }),
  
  // For upcoming view
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(20)
    .optional()
    .messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100'
    }),
  
  // Common filters
  sessionType: Joi.string()
    .valid('yoga', 'pilates', 'aerobics', 'zumba', 'cross circuit', 'kick-boxing')
    .trim()
    .optional()
    .messages({
      'string.base': 'Session type must be a string',
      'any.only': 'Session type must be one of: yoga, pilates, aerobics, zumba, cross circuit, kick-boxing'
    })
});

/**
 * Schema for validating PATCH /api/gym/sessions/:sessionId body
 * All fields are optional for updates
 */
export const updateGymSessionSchema = Joi.object({
  date: Joi.date().iso().optional().messages({
    'date.base': 'date must be a valid date',
    'date.format': 'date must be an ISO date string'
  }),
  durationMinutes: Joi.number().integer().min(15).max(6 * 60).optional().messages({
    'number.base': 'durationMinutes must be a number',
    'number.integer': 'durationMinutes must be an integer',
    'number.min': 'durationMinutes must be at least 15',
    'number.max': 'durationMinutes cannot exceed 360'
  }),
  type: Joi.string().valid('yoga', 'pilates', 'aerobics', 'zumba', 'cross circuit', 'kick-boxing').optional().messages({
    'any.only': 'type must be one of: yoga, pilates, aerobics, zumba, cross circuit, kick-boxing'
  }),
  maxParticipants: Joi.number().integer().min(0).optional().messages({
    'number.base': 'maxParticipants must be a number',
    'number.integer': 'maxParticipants must be an integer',
    'number.min': 'maxParticipants cannot be negative'
  })
}).min(1).messages({
  'object.min': 'At least one field must be provided for update'
});

/**
 * Schema for validating POST /api/gym/sessions/:sessionId/register body
 */
export const gymRegistrationSchema = Joi.object({
  firstName: Joi.string()
    .trim()
    .min(1)
    .max(50)
    .required()
    .messages({
      'any.required': 'First name is required',
      'string.base': 'First name must be a string',
      'string.empty': 'First name cannot be empty',
      'string.min': 'First name must be at least 1 character',
      'string.max': 'First name cannot exceed 50 characters'
    }),
  
  lastName: Joi.string()
    .trim()
    .min(1)
    .max(50)
    .required()
    .messages({
      'any.required': 'Last name is required',
      'string.base': 'Last name must be a string',
      'string.empty': 'Last name cannot be empty',
      'string.min': 'Last name must be at least 1 character',
      'string.max': 'Last name cannot exceed 50 characters'
    }),
  
  email: Joi.string()
    .trim()
    .email()
    .required()
    .messages({
      'any.required': 'Email is required',
      'string.base': 'Email must be a string',
      'string.email': 'Email must be a valid email address',
      'string.empty': 'Email cannot be empty'
    }),
  
  universityId: Joi.string()
    .trim()
    .min(1)
    .max(50)
    .required()
    .messages({
      'any.required': 'University ID is required',
      'string.base': 'University ID must be a string',
      'string.empty': 'University ID cannot be empty',
      'string.min': 'University ID must be at least 1 character',
      'string.max': 'University ID cannot exceed 50 characters'
    }),
  
  role: Joi.string()
    .valid('Student', 'Staff', 'TA', 'Professor')
    .required()
    .messages({
      'any.required': 'Role is required',
      'any.only': 'Role must be one of: Student, Staff, TA, Professor'
    })
});

/**
 * Schema for validating session ID parameter
 */
export const sessionIdParamSchema = Joi.object({
  sessionId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'any.required': 'Session ID is required',
      'string.base': 'Session ID must be a string',
      'string.pattern.base': 'Session ID must be a valid MongoDB ObjectId'
    })
});

/**
 * Schema for validating GET /api/gym/registrations query parameters
 */
export const getRegistrationsQuerySchema = Joi.object({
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
    }),
  
  status: Joi.string()
    .valid('Registered', 'Cancelled')
    .optional()
    .messages({
      'string.base': 'Status must be a string',
      'any.only': 'Status must be either "Registered" or "Cancelled"'
    })
});

