import Joi from 'joi';
import { validationConfig } from '../config/validation.js';

export const bazaarCreateSchema = Joi.object({
  type: Joi.string().valid('Bazaar').optional(), // Allow type field to pass through
  name: Joi.string().min(2).max(200).required(),
  description: Joi.string().max(2000).allow('', null),
  location: Joi.string().max(500).required(),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().required(),
  registrationDeadline: Joi.date().iso().required(),
  price: Joi.number().min(0).optional(),
  participationFee: Joi.number().min(0).optional(), // Vendor participation fee
  restrictedTo: Joi.array().items(
    Joi.string().valid('Student', 'Staff', 'TA', 'Professor', 'Vendor')
  ).optional()
});

export const bazaarUpdateSchema = bazaarCreateSchema.fork(['name', 'location', 'startDate', 'endDate', 'registrationDeadline', 'participationFee', 'price', 'description', 'restrictedTo'], (schema) => schema.optional());

export const tripCreateSchema = Joi.object({
  type: Joi.string().valid('Trip').optional(), // Allow type field to pass through
  name: Joi.string().min(2).max(200).required(),
  description: Joi.string().max(2000).allow('', null),
  location: Joi.string().max(500).required(),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().required(),
  registrationDeadline: Joi.date().iso().optional(),
  price: Joi.number().min(0).required(),
  capacity: Joi.number().integer().min(1).optional(),
  restrictedTo: Joi.array().items(
    Joi.string().valid('Student', 'Staff', 'TA', 'Professor', 'Vendor')
  ).optional()
});

export const tripUpdateSchema = tripCreateSchema.fork(['name', 'location', 'startDate', 'endDate', 'price', 'registrationDeadline'], (schema) => schema.optional());

export const conferenceCreateSchema = Joi.object({
  type: Joi.string().valid('Conference').optional(), // Allow type field to pass through
  name: Joi.string().min(2).max(200).required(),
  description: Joi.string().max(2000).required(), // Short description
  // Location is optional for conferences
  location: Joi.string().max(500).allow('', null).optional(),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().required(),
  agenda: Joi.string().max(5000).required(), // Full agenda
  websiteLink: Joi.string().uri().max(1000).optional(), // Conference website link
  budget: Joi.number().min(0).required(), // Required budget
  fundingSource: Joi.string().valid('External', 'GUC').required(), // Source of funding
  extraResources: Joi.string().max(2000).optional(), // Extra required resources
  restrictedTo: Joi.array().items(
    Joi.string().valid('Student', 'Staff', 'TA', 'Professor', 'Vendor')
  ).optional()
});

export const conferenceUpdateSchema = conferenceCreateSchema.fork(
  ['name', 'description', 'location', 'startDate', 'endDate', 'agenda', 'budget', 'fundingSource'],
  (schema, helper) => schema.optional()
);

export const gymSessionCreateSchema = Joi.object({
  name: Joi.string().min(2).max(200).required(),
  description: Joi.string().max(2000).allow('', null),
  location: Joi.string().max(500).required(),
  startDate: Joi.date().iso().required(), // Date and time of session
  durationMinutes: Joi.number().integer().min(15).max(240).required(), // Duration in minutes
  sessionType: Joi.string()
    .valid('Yoga', 'Pilates', 'Aerobics', 'Zumba', 'Cross Circuit', 'Kick-Boxing')
    .required(), // Type of gym session
  maxParticipants: Joi.number().integer().min(1).required() // Max number of participants
});

export const gymSessionUpdateSchema = Joi.object({
  // Only date, time, and duration can be edited (Req 86)
  startDate: Joi.date().iso().optional(),
  durationMinutes: Joi.number().integer().min(15).max(240).optional()
});

export const workshopCreateSchema = Joi.object({
  type: Joi.string().valid('Workshop').optional(), // Allow type field to pass through
  name: Joi.string().min(2).max(200).required(), // Workshop name
  description: Joi.string().max(2000).required(), // Short description
  location: Joi.string().valid('GUC Cairo', 'GUC Berlin').required(), // Location
  startDate: Joi.date().iso().required(), // Start date and time
  endDate: Joi.date().iso().required(), // End date and time
  agenda: Joi.string().max(5000).required(), // Full agenda
  faculty: Joi.string().max(200).required(), // Faculty responsible (MET, IET, etc.)
  professorName: Joi.string().max(500).required(), // Professor(s) participating
  budget: Joi.number().min(0).required(), // Required budget
  fundingSource: Joi.string().valid('External', 'GUC').required(), // Funding source
  extraResources: Joi.string().max(2000).optional(), // Extra required resources
  capacity: Joi.number().integer().min(1).required(), // Capacity
  registrationDeadline: Joi.date().iso().required(), // Registration deadline
  price: Joi.number().min(0).optional(), // Price for the workshop
  restrictedTo: Joi.array().items(
    Joi.string().valid('Student', 'Staff', 'TA', 'Professor', 'Vendor')
  ).optional()
});

export const workshopUpdateSchema = workshopCreateSchema.fork(
  ['name', 'description', 'location', 'startDate', 'endDate', 'agenda', 'faculty', 'professorName', 'budget', 'fundingSource', 'extraResources', 'capacity', 'registrationDeadline', 'price'],
  (schema) => schema.optional()
);

// Unified event creation schema - validates the 'type' field
export const eventCreateSchema = Joi.object({
  type: Joi.string().valid('Bazaar', 'Trip', 'Conference', 'Workshop').required()
}).unknown(true); // Allow other fields to pass through for type-specific validation

// Schema for querying/filtering events
export const eventsQuerySchema = Joi.object({
  // Pagination
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  
  // Filtering
  type: Joi.string().valid('Workshop', 'Trip', 'Bazaar', 'Conference', 'GymSession', 'Booth').optional(),
  excludeTypes: Joi.alternatives().try(
    Joi.array().items(Joi.string().valid('Workshop', 'Trip', 'Bazaar', 'Conference', 'GymSession', 'Booth')),
    Joi.string().valid('Workshop', 'Trip', 'Bazaar', 'Conference', 'GymSession', 'Booth')
  ).optional(), // Exclude specific event types from results
  status: Joi.string().valid('Pending', 'Published', 'Cancelled').optional(),
  location: Joi.string().max(500).optional(),
  isArchived: Joi.boolean().optional(), // Filter by archived status
  
  // Date filtering
  startDateFrom: Joi.date().iso().optional(),
  startDateTo: Joi.date().iso().optional(),
  strictStartDate: Joi.boolean().optional(),
  
  // Sorting
  sortBy: Joi.string().valid('name', 'startDate', 'endDate', 'createdAt', 'price', 'type').default('startDate'),
  sortOrder: Joi.string().valid('asc', 'desc').default('asc'),
  
  // Search - Generic search across name, description, and professor name
  search: Joi.string().max(200).optional(),
  
  // Specific search fields
  eventName: Joi.string().max(200).optional(), // Search specifically by event name
  professorName: Joi.string().max(200).optional() // Search specifically by professor name
});

// Workflow validation schemas
export const rejectWorkshopSchema = Joi.object({
  reason: Joi.string().min(10).max(1000).required() // Rejection reason (10-1000 chars)
});

export const requestEditsSchema = Joi.object({
  editRequests: Joi.string().min(10).max(2000).required() // Edit requests (10-2000 chars)
});

// Unified workshop status update schema
export const updateWorkshopStatusSchema = Joi.object({
  status: Joi.string().valid('published', 'rejected', 'edits_requested').required(),
  comment: Joi.string().min(10).max(2000).when('status', {
    is: Joi.string().valid('rejected', 'edits_requested'),
    then: Joi.required(),
    otherwise: Joi.optional()
  })
});

// Event access restriction schema (Req 50)
export const updateRestrictionsSchema = Joi.object({
  restrictedTo: Joi.array().items(
    Joi.string().valid('Student', 'Staff', 'TA', 'Professor', 'Vendor')
  ).optional().default([])
});

// Event ID param validation for workshop participants
export const eventIdParamSchema = Joi.object({
  eventId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required().messages({
    'string.pattern.base': 'Invalid event ID format'
  })
});
