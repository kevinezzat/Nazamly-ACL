import Joi from 'joi';

// Schema for creating an ushering form
export const createUsheringFormSchema = Joi.object({
  event: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required().messages({
    'string.pattern.base': 'Event ID must be a valid ObjectId',
    'any.required': 'Event ID is required'
  }),
  neededUshersNumber: Joi.number().integer().min(1).required().messages({
    'number.base': 'Needed ushers number must be a number',
    'number.min': 'Needed ushers number must be at least 1',
    'any.required': 'Needed ushers number is required'
  }),
  teams: Joi.array().min(1).items(
    Joi.object({
      name: Joi.string().trim().min(2).max(100).required().messages({
        'string.empty': 'Team name cannot be empty',
        'string.min': 'Team name must be at least 2 characters',
        'string.max': 'Team name must not exceed 100 characters',
        'any.required': 'Team name is required'
      }),
      description: Joi.string().trim().min(5).max(500).required().messages({
        'string.empty': 'Team description cannot be empty',
        'string.min': 'Team description must be at least 5 characters',
        'string.max': 'Team description must not exceed 500 characters',
        'any.required': 'Team description is required'
      }),
      calendarLink: Joi.string().uri().trim().required().messages({
        'string.uri': 'Calendar link must be a valid URL',
        'any.required': 'Calendar link is required'
      })
    })
  ).required().custom((teams, helpers) => {
    // Ensure team names are unique within the form
    const teamNames = teams.map(t => t.name.toLowerCase());
    const uniqueNames = new Set(teamNames);
    if (teamNames.length !== uniqueNames.size) {
      return helpers.error('any.custom', { message: 'Team names must be unique' });
    }
    return teams;
  }).messages({
    'array.min': 'At least one team is required',
    'any.required': 'Teams array is required'
  }),
  compensation: Joi.string().trim().min(2).max(200).required().messages({
    'string.empty': 'Compensation cannot be empty',
    'string.min': 'Compensation must be at least 2 characters',
    'string.max': 'Compensation must not exceed 200 characters',
    'any.required': 'Compensation is required'
  }),
  signupDeadline: Joi.date().iso().greater('now').required().messages({
    'date.base': 'Signup deadline must be a valid date',
    'date.greater': 'Signup deadline must be in the future',
    'any.required': 'Signup deadline is required'
  })
});

// Schema for toggling signup status
export const toggleSignupSchema = Joi.object({
  isSignupOpen: Joi.boolean().required().messages({
    'boolean.base': 'isSignupOpen must be a boolean value',
    'any.required': 'isSignupOpen is required'
  })
});

// Schema for student signup
export const studentSignupSchema = Joi.object({
  firstName: Joi.string().trim().min(2).max(50).required().messages({
    'string.empty': 'First name cannot be empty',
    'string.min': 'First name must be at least 2 characters',
    'string.max': 'First name must not exceed 50 characters',
    'any.required': 'First name is required'
  }),
  lastName: Joi.string().trim().min(2).max(50).required().messages({
    'string.empty': 'Last name cannot be empty',
    'string.min': 'Last name must be at least 2 characters',
    'string.max': 'Last name must not exceed 50 characters',
    'any.required': 'Last name is required'
  }),
  email: Joi.string().email().lowercase().trim().required().messages({
    'string.email': 'Email must be a valid email address',
    'any.required': 'Email is required'
  }),
  phoneNumber: Joi.string().trim().pattern(/^[0-9\s\-\+\(\)]+$/).min(7).max(20).required().messages({
    'string.pattern.base': 'Phone number must contain only numbers and phone formatting characters',
    'string.min': 'Phone number must be at least 7 characters',
    'string.max': 'Phone number must not exceed 20 characters',
    'any.required': 'Phone number is required'
  }),
  emergencyContact: Joi.string().trim().pattern(/^[0-9\s\-\+\(\)]+$/).min(7).max(20).required().messages({
    'string.pattern.base': 'Emergency contact must contain only numbers and phone formatting characters',
    'string.min': 'Emergency contact must be at least 7 characters',
    'string.max': 'Emergency contact must not exceed 20 characters',
    'any.required': 'Emergency contact is required'
  }),
  selectedTeam: Joi.string().trim().min(2).max(100).required().messages({
    'string.empty': 'Selected team cannot be empty',
    'string.min': 'Selected team must be at least 2 characters',
    'string.max': 'Selected team must not exceed 100 characters',
    'any.required': 'Selected team is required'
  })
});

// Schema for ushering form ID parameter
export const usheringFormIdParamSchema = Joi.object({
  formId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required().messages({
    'string.pattern.base': 'Form ID must be a valid ObjectId',
    'any.required': 'Form ID is required'
  })
});

// Schema for query parameters when getting all forms
export const getAllUsheringFormsSchema = Joi.object({
  event: Joi.string().regex(/^[0-9a-fA-F]{24}$/).optional().messages({
    'string.pattern.base': 'Event ID must be a valid ObjectId'
  }),
  status: Joi.string().valid('open', 'closed').optional().messages({
    'any.only': 'Status must be either "open" or "closed"'
  }),
  upcoming: Joi.boolean().optional().messages({
    'boolean.base': 'Upcoming must be a boolean value'
  })
});

// Schema for query parameters when getting applications
export const getApplicationsSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1).optional(),
  limit: Joi.number().integer().min(1).max(100).default(20).optional(),
  status: Joi.string().valid('Active', 'Cancelled').optional().messages({
    'any.only': 'Status must be either "Active" or "Cancelled"'
  }),
  team: Joi.string().trim().optional()
});
