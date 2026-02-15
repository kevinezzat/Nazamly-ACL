import Joi from 'joi';

/**
 * Validation schema for attendee object
 */
const attendeeSchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(1)
    .max(100)
    .required()
    .messages({
      'string.empty': 'Attendee name is required',
      'string.min': 'Attendee name must be at least 1 character long',
      'string.max': 'Attendee name cannot exceed 100 characters',
      'any.required': 'Attendee name is required'
    }),
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Attendee email must be a valid email address',
      'string.empty': 'Attendee email is required',
      'any.required': 'Attendee email is required'
    })
});

/**
 * Validation schema for applying to a bazaar event
 */
export const applyToBazaarSchema = Joi.object({
  eventId: Joi.string()
    .hex()
    .length(24)
    .required()
    .messages({
      'string.hex': 'Event ID must be a valid hexadecimal string',
      'string.length': 'Event ID must be exactly 24 characters long',
      'any.required': 'Event ID is required'
    }),
  attendees: Joi.array()
    .items(attendeeSchema)
    .min(1)
    .max(5)
    .required()
    .messages({
      'array.min': 'At least one attendee is required',
      'array.max': 'Maximum of 5 attendees allowed',
      'any.required': 'Attendees list is required'
    }),
  boothSize: Joi.string()
    .trim()
    .min(1)
    .max(50)
    .required()
    .messages({
      'string.empty': 'Booth size is required',
      'string.min': 'Booth size must be specified',
      'string.max': 'Booth size cannot exceed 50 characters',
      'any.required': 'Booth size is required'
    }),
  boothCode: Joi.string()
    .pattern(/^[A-Z]{1,2}[1-9][0-9]?$/)
    .optional()
    .messages({
      'string.pattern.base': 'Booth code must be like A1, B12'
    }),
  type: Joi.string()
    .valid('bazaar')
    .optional()
    .messages({
      'any.only': 'Type must be "bazaar" for bazaar applications'
    })
});

/**
 * Validation schema for applying for a platform booth
 */
export const applyForPlatformBoothSchema = Joi.object({
  attendees: Joi.array()
    .items(attendeeSchema)
    .min(1)
    .max(5)
    .required()
    .messages({
      'array.min': 'At least one attendee is required',
      'array.max': 'Maximum of 5 attendees allowed',
      'any.required': 'Attendees list is required'
    }),
  boothSize: Joi.string()
    .trim()
    .min(1)
    .max(50)
    .required()
    .messages({
      'string.empty': 'Booth size is required',
      'string.min': 'Booth size must be specified',
      'string.max': 'Booth size cannot exceed 50 characters',
      'any.required': 'Booth size is required'
    }),
  setupDuration: Joi.number()
    .integer()
    .min(1)
    .max(4)
    .required()
    .messages({
      'number.base': 'Setup duration must be a number',
      'number.integer': 'Setup duration must be a whole number',
      'number.min': 'Setup duration must be at least 1 week',
      'number.max': 'Setup duration cannot exceed 4 weeks',
      'any.required': 'Setup duration is required'
    }),
  setupLocation: Joi.string()
    .trim()
    .min(1)
    .max(200)
    .required()
    .messages({
      'string.empty': 'Setup location is required',
      'string.min': 'Setup location must be specified',
      'string.max': 'Setup location cannot exceed 200 characters',
      'any.required': 'Setup location is required'
    }),
  boothCode: Joi.string()
    .pattern(/^[A-Z]{1,2}[1-9][0-9]?$/)
    .required()
    .messages({
      'string.pattern.base': 'Booth code must be like A1, B12',
      'any.required': 'Booth code is required'
    })
});

/**
 * Validation schema for event ID parameter
 */
export const eventIdParamSchema = Joi.object({
  eventId: Joi.string()
    .hex()
    .length(24)
    .required()
    .messages({
      'string.hex': 'Event ID must be a valid hexadecimal string',
      'string.length': 'Event ID must be exactly 24 characters long',
      'any.required': 'Event ID is required'
    })
});

/**
 * Validation schema for pagination query parameters
 */
export const paginationQuerySchema = Joi.object({
  page: Joi.number()
    .integer()
    .min(1)
    .default(1)
    .messages({
      'number.base': 'Page must be a number',
      'number.integer': 'Page must be a whole number',
      'number.min': 'Page must be at least 1'
    }),
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(10)
    .messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be a whole number',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100'
    })
});

/**
 * Validates bazaar application data
 * @param {Object} data - The request data containing params and body
 * @param {Object} data.params - Request parameters (can be empty for body-based eventId)
 * @param {Object} data.body - Request body containing eventId, attendees, boothSize
 * @returns {Object} Validation result with isValid, errors, and sanitizedData
 */
export const validateBazaarApplicationData = (data) => {
  const { body } = data;

  // Validate request body (eventId is now in body)
  const { error: bodyError, value: sanitizedBody } = applyToBazaarSchema.validate(body, { 
    abortEarly: false,
    stripUnknown: true 
  });
  
  if (bodyError) {
    const errors = bodyError.details.map(detail => detail.message);
    return {
      isValid: false,
      errors: errors,
      field: 'body'
    };
  }

  return {
    isValid: true,
    errors: null,
    sanitizedData: {
      params: {}, // No params needed anymore
      body: sanitizedBody
    }
  };
};

/**
 * Validates platform booth application data
 * @param {Object} body - The request body data
 * @returns {Object} Validation result with isValid, errors, and sanitizedData
 */
export const validatePlatformBoothApplicationData = (body) => {
  const { error, value: sanitizedData } = applyForPlatformBoothSchema.validate(body, { 
    abortEarly: false,
    stripUnknown: true 
  });

  if (error) {
    const errors = error.details.map(detail => detail.message);
    return {
      isValid: false,
      errors: errors
    };
  }

  return {
    isValid: true,
    errors: null,
    sanitizedData: sanitizedData
  };
};

/**
 * Validates pagination query parameters
 * @param {Object} query - The request query parameters
 * @returns {Object} Validation result with isValid, errors, and sanitizedData
 */
export const validatePaginationQuery = (query) => {
  const { error, value: sanitizedData } = paginationQuerySchema.validate(query, { 
    abortEarly: false,
    stripUnknown: true,
    convert: true
  });

  if (error) {
    const errors = error.details.map(detail => detail.message);
    return {
      isValid: false,
      errors: errors
    };
  }

  return {
    isValid: true,
    errors: null,
    sanitizedData: sanitizedData
  };
};

/**
 * Generic validation function
 * @param {Object} schema - Joi validation schema
 * @param {Object} data - Data to validate
 * @returns {Object} Validation result
 */
export const validateData = (schema, data) => {
  const { error, value: sanitizedData } = schema.validate(data, { 
    abortEarly: false,
    stripUnknown: true 
  });

  if (error) {
    const errors = error.details.map(detail => detail.message);
    return {
      isValid: false,
      errors: errors
    };
  }

  return {
    isValid: true,
    errors: null,
    sanitizedData: sanitizedData
  };
};

/**
 * Validation schema for vendor applications query parameters
 */
export const applicationsQuerySchema = Joi.object({
  status: Joi.string()
    .valid('pending', 'approved', 'rejected', 'on-hold', 'new')
    .optional()
    .messages({
      'any.only': 'Status must be one of pending, approved, rejected, on-hold, new'
    }),
  vendor: Joi.string()
    .hex()
    .length(24)
    .optional()
    .messages({
      'string.hex': 'Vendor ID must be a valid hexadecimal string',
      'string.length': 'Vendor ID must be exactly 24 characters long'
    }),
  type: Joi.string()
    .valid('bazaar', 'platform')
    .optional()
    .messages({
      'any.only': 'Type must be one of bazaar, platform'
    })
  // Listing will return all application types when vendor is omitted
});

/**
 * Validates applications listing query parameters
 * @param {Object} query - The request query parameters
 * @returns {Object} Validation result with isValid, errors, and sanitizedData
 */
export const validateApplicationsQuery = (query) => {
  const { error, value: sanitizedData } = applicationsQuerySchema.validate(query, {
    abortEarly: false,
    stripUnknown: true,
    convert: true
  });

  if (error) {
    const errors = error.details.map(detail => detail.message);
    return {
      isValid: false,
      errors: errors
    };
  }

  return {
    isValid: true,
    errors: null,
    sanitizedData: sanitizedData
  };
};

/**
 * Validation schema for changing an application status
 */
export const applicationIdParamSchema = Joi.object({
  id: Joi.string()
    .hex()
    .length(24)
    .required()
    .messages({
      'string.hex': 'Application ID must be a valid hexadecimal string',
      'string.length': 'Application ID must be exactly 24 characters long',
      'any.required': 'Application ID is required'
    })
});

export const applicationStatusBodySchema = Joi.object({
  status: Joi.string()
    .valid('approved', 'rejected', 'pending', 'on-hold')
    .required()
    .messages({
      'any.only': 'Status must be one of: pending, on-hold, approved, rejected',
      'any.required': 'Status is required'
    })
});

export const validateApplicationStatusChange = (params, body) => {
  const { error: paramError, value: sanitizedParams } = applicationIdParamSchema.validate(params, { abortEarly: false });
  if (paramError) {
    return {
      isValid: false,
      errors: [paramError.details[0].message],
      field: 'params'
    };
  }

  const { error: bodyError, value: sanitizedBody } = applicationStatusBodySchema.validate(body, { abortEarly: false, stripUnknown: true });
  if (bodyError) {
    const errors = bodyError.details.map(d => d.message);
    return {
      isValid: false,
      errors: errors,
      field: 'body'
    };
  }

  return {
    isValid: true,
    errors: null,
    sanitizedData: {
      params: sanitizedParams,
      body: sanitizedBody
    }
  };
};

/**
 * Validation schema for loyalty program application
 */
export const loyaltyProgramApplicationSchema = Joi.object({
  discountRate: Joi.number()
    .min(0.01)
    .max(100)
    .precision(2)
    .required()
    .messages({
      'number.base': 'Discount rate must be a number',
      'number.min': 'Discount rate must be greater than 0',
      'number.max': 'Discount rate cannot exceed 100',
      'any.required': 'Discount rate is required'
    }),
  promoCode: Joi.string()
    .trim()
    .uppercase()
    .min(3)
    .max(20)
    .pattern(/^[A-Z0-9]+$/)
    .required()
    .messages({
      'string.empty': 'Promo code is required',
      'string.min': 'Promo code must be at least 3 characters long',
      'string.max': 'Promo code cannot exceed 20 characters',
      'string.pattern.base': 'Promo code can only contain uppercase letters and numbers',
      'any.required': 'Promo code is required'
    }),
  termsAndConditions: Joi.string()
    .trim()
    .min(10)
    .max(2000)
    .required()
    .messages({
      'string.empty': 'Terms and conditions are required',
      'string.min': 'Terms and conditions must be at least 10 characters long',
      'string.max': 'Terms and conditions cannot exceed 2000 characters',
      'any.required': 'Terms and conditions are required'
    })
});

/**
 * Validate loyalty program application data
 */
export const validateLoyaltyProgramApplication = (data) => {
  const { error, value } = loyaltyProgramApplicationSchema.validate(data, {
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