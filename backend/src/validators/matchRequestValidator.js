import Joi from 'joi';

/**
 * Validation schema for creating a match request
 */
export const createMatchRequestSchema = Joi.object({
  courtId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'Invalid court ID format',
      'any.required': 'Court ID is required'
    }),
  
  sport: Joi.string()
    .valid('Basketball', 'Tennis', 'Football')
    .required()
    .messages({
      'any.only': 'Sport must be Basketball, Tennis, or Football',
      'any.required': 'Sport is required'
    }),
  
  date: Joi.date()
    .iso()
    .min('now')
    .required()
    .messages({
      'date.base': 'Invalid date format',
      'date.min': 'Date must be in the future',
      'any.required': 'Date is required'
    }),
  
  timeSlot: Joi.string()
    .pattern(/^([0-1][0-9]|2[0-3]):([0-5][0-9])\s*-\s*([0-1][0-9]|2[0-3]):([0-5][0-9])$/)
    .required()
    .messages({
      'string.pattern.base': 'Time slot must be in format "HH:MM - HH:MM" (e.g., "10:00 - 11:30")',
      'any.required': 'Time slot is required'
    }),
  
  skillLevel: Joi.string()
    .valid('Beginner', 'Intermediate', 'Advanced', 'Pro')
    .required()
    .messages({
      'any.only': 'Skill level must be Beginner, Intermediate, Advanced, or Pro',
      'any.required': 'Skill level is required'
    }),

  capacity: Joi.number()
    .integer()
    .min(2)
    .max(20)
    .required()
    .messages({
      'number.base': 'Capacity must be a number',
      'number.min': 'Capacity must be at least 2 players',
      'number.max': 'Capacity cannot exceed 20 players',
      'any.required': 'Capacity is required'
    }),
  
  contactInfo: Joi.string()
    .max(200)
    .required()
    .messages({
      'string.max': 'Contact info cannot exceed 200 characters',
      'any.required': 'Contact info is required'
    })
});

/**
 * Validation schema for match request filters
 */
export const matchRequestFiltersSchema = Joi.object({
  sport: Joi.string()
    .valid('Basketball', 'Tennis', 'Football')
    .optional(),
  
  date: Joi.date()
    .iso()
    .optional(),
  
  timeSlot: Joi.string()
    .pattern(/^([0-1][0-9]|2[0-3]):([0-5][0-9])\s*-\s*([0-1][0-9]|2[0-3]):([0-5][0-9])$/)
    .optional(),
  
  skillLevel: Joi.string()
    .valid('Beginner', 'Intermediate', 'Advanced', 'Pro')
    .optional(),
  
  courtId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional(),
  
  page: Joi.number()
    .integer()
    .min(1)
    .default(1)
    .optional(),
  
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(20)
    .optional()
});

/**
 * Validate match request creation data
 */
export const validateCreateMatchRequest = (data) => {
  const { error, value } = createMatchRequestSchema.validate(data, {
    abortEarly: false,
    stripUnknown: true
  });
  
  if (error) {
    const errors = error.details.map(detail => detail.message);
    return {
      isValid: false,
      errors
    };
  }
  
  return {
    isValid: true,
    sanitizedData: value
  };
};

/**
 * Validate match request filters
 */
export const validateMatchRequestFilters = (data) => {
  const { error, value } = matchRequestFiltersSchema.validate(data, {
    abortEarly: false,
    stripUnknown: true
  });
  
  if (error) {
    const errors = error.details.map(detail => detail.message);
    return {
      isValid: false,
      errors
    };
  }
  
  return {
    isValid: true,
    sanitizedData: value
  };
};
