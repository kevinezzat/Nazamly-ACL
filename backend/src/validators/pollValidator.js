import Joi from 'joi';
import { ROLE_VALUES } from '../constants/roles.js';

/**
 * Validation schema for querying polls with filters
 */
export const pollsQuerySchema = Joi.object({
  // Pagination
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),

  // Filtering
  status: Joi.string().valid('draft', 'active', 'closed').optional(),
  createdBy: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).optional(),
  
  // Date filtering for voting period
  votingStartFrom: Joi.date().iso().optional(),
  votingStartTo: Joi.date().iso().optional(),
  votingEndFrom: Joi.date().iso().optional(),
  votingEndTo: Joi.date().iso().optional(),
  
  // Date filtering for event duration
  eventStartFrom: Joi.date().iso().optional(),
  eventStartTo: Joi.date().iso().optional(),
  eventEndFrom: Joi.date().iso().optional(),
  eventEndTo: Joi.date().iso().optional(),

  // Search by title
  search: Joi.string().max(200).optional(),

  // Sorting
  sortBy: Joi.string().valid('title', 'createdAt', 'votingPeriod.startDate', 'votingPeriod.endDate', 'eventDuration.startDate', 'eventDuration.endDate').default('createdAt'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc')
});

/**
 * Validation schema for creating a new poll
 * Validates all required fields according to the Poll model
 */
export const createPollSchema = Joi.object({
  title: Joi.string().min(2).max(200).trim().required()
    .messages({
      'string.empty': 'Poll title is required',
      'string.min': 'Poll title must be at least 2 characters',
      'string.max': 'Poll title cannot exceed 200 characters',
      'any.required': 'Poll title is required'
    }),

  description: Joi.string().max(2000).trim().optional().allow(''),

  // Event duration (when the booth will actually exist)
  eventDuration: Joi.object({
    startDate: Joi.date().iso().required()
      .messages({
        'date.base': 'Event start date must be a valid date',
        'any.required': 'Event start date is required'
      }),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).required()
      .messages({
        'date.base': 'Event end date must be a valid date',
        'date.min': 'Event end date must be after start date',
        'any.required': 'Event end date is required'
      })
  }).required(),

  // Voting period (optional fields)
  votingPeriod: Joi.object({
    startDate: Joi.date().iso().optional().allow(null),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).optional().allow(null)
      .messages({
        'date.min': 'Voting end date must be after voting start date'
      })
  }).optional(),

  // Vendor applications (BoothApplication IDs) - must be valid MongoDB IDs
  options: Joi.array()
    .items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/))
    .min(2)
    .required()
    .messages({
      'array.min': 'At least 2 vendor applications are required for a poll',
      'string.pattern.base': 'Invalid vendor application ID format',
      'any.required': 'Vendor applications (options) are required'
    }),

  // Poll status: 'draft' or 'active' (not 'closed' on creation)
  status: Joi.string()
    .valid('draft', 'active')
    .default('draft')
    .messages({
      'any.only': 'Status must be either "draft" or "active" when creating a poll'
    }),

  // Allowed voters (roles that can vote)
  allowedVoters: Joi.array()
    .items(Joi.string().valid(...ROLE_VALUES))
    .min(1)
    .required()
    .messages({
      'array.min': 'At least one voter role must be specified',
      'any.only': `Allowed voters must be valid roles: ${ROLE_VALUES.join(', ')}`,
      'any.required': 'Allowed voters are required'
    })
});

/**
 * Validation schema for updating an existing poll
 * All fields are optional, but must be valid if provided
 */
export const updatePollSchema = Joi.object({
  title: Joi.string().min(2).max(200).trim().optional()
    .messages({
      'string.min': 'Poll title must be at least 2 characters',
      'string.max': 'Poll title cannot exceed 200 characters'
    }),

  description: Joi.string().max(2000).trim().optional().allow(''),

  // Event duration (when the booth will actually exist)
  eventDuration: Joi.object({
    startDate: Joi.date().iso().required()
      .messages({
        'date.base': 'Event start date must be a valid date',
        'any.required': 'Event start date is required'
      }),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).required()
      .messages({
        'date.base': 'Event end date must be a valid date',
        'date.min': 'Event end date must be after start date',
        'any.required': 'Event end date is required'
      })
  }).optional(),

  // Voting period (optional fields)
  votingPeriod: Joi.object({
    startDate: Joi.date().iso().optional().allow(null),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).optional().allow(null)
      .messages({
        'date.min': 'Voting end date must be after voting start date'
      })
  }).optional(),

  // Vendor applications (BoothApplication IDs) - must be valid MongoDB IDs
  options: Joi.array()
    .items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/))
    .min(2)
    .optional()
    .messages({
      'array.min': 'At least 2 vendor applications are required for a poll',
      'string.pattern.base': 'Invalid vendor application ID format'
    }),

  // Poll status: can transition draft → active → closed
  status: Joi.string()
    .valid('draft', 'active', 'closed')
    .optional()
    .messages({
      'any.only': 'Status must be one of: draft, active, closed'
    }),

  // Allowed voters (roles that can vote)
  allowedVoters: Joi.array()
    .items(Joi.string().valid(...ROLE_VALUES))
    .min(1)
    .optional()
    .messages({
      'array.min': 'At least one voter role must be specified',
      'any.only': `Allowed voters must be valid roles: ${ROLE_VALUES.join(', ')}`
    })
}).min(1).messages({
  'object.min': 'At least one field must be provided for update'
});
