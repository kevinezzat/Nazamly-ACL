/**
 * Authentication-specific validation using Joi
 * Provides comprehensive schema-based validation for auth operations
 */

import Joi from 'joi';
import { validationConfig } from '../config/validation.js';
import { ROLES, ROLE_VALUES } from '../constants/roles.js';

/**
 * Joi schema for user creation validation
 * Validates role, email, password, and role-specific required fields
 * Used for signup, admin user creation, and other user creation endpoints
 * Uses configuration from environment variables
 */
export const userCreationSchema = Joi.object({
  role: Joi.string()
    .valid(...ROLE_VALUES.map(r => r.toLowerCase()))
    .required()
    .messages({
      'any.only': 'Invalid role.',
      'any.required': 'Role is required'
    }),

  email: Joi.string()
    .email()
    .required()
    .custom((value, helpers) => {
      const { role } = helpers.state.ancestors[0];
      
      if (role === ROLES.STUDENT.toLowerCase() && !value.endsWith(validationConfig.email.studentDomain)) {
        return helpers.error('any.invalid', { 
          message: `Students must use an email ending with ${validationConfig.email.studentDomain}` 
        });
      }
      
      if (role === ROLES.STAFF.toLowerCase() && !value.endsWith(validationConfig.email.staffDomain)) {
        return helpers.error('any.invalid', { 
          message: `Staff must use an email ending with ${validationConfig.email.staffDomain}` 
        });
      }
      
      return value.toLowerCase();
    })
    .messages({
      'string.email': 'Invalid email format',
      'any.required': 'Email is required',
      'any.invalid': '{{#message}}'
    }),

  password: Joi.string()
    .min(validationConfig.password.minLength)
    .max(validationConfig.password.maxLength)
    .required()
    .custom((value, helpers) => {
      // Check for at least one uppercase letter
      if (!/[A-Z]/.test(value)) {
        return helpers.error('string.pattern.base', { 
          message: 'Password must contain at least one uppercase letter' 
        });
      }
      
      // Check for at least one lowercase letter
      if (!/[a-z]/.test(value)) {
        return helpers.error('string.pattern.base', { 
          message: 'Password must contain at least one lowercase letter' 
        });
      }
      
      // Check for at least one number
      if (!/[0-9]/.test(value)) {
        return helpers.error('string.pattern.base', { 
          message: 'Password must contain at least one number' 
        });
      }
      
      // Check for at least one special character/symbol
      if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value)) {
        return helpers.error('string.pattern.base', { 
          message: 'Password must contain at least one special character' 
        });
      }
      
      return value;
    })
    .messages({
      'string.min': `Password must be at least ${validationConfig.password.minLength} characters long`,
      'string.max': `Password must not exceed ${validationConfig.password.maxLength} characters`,
      'any.required': 'Password is required',
      'string.empty': 'Password cannot be empty',
      'string.pattern.base': '{{#message}}'
    }),

  firstName: Joi.string()
    .when('role', {
      is: Joi.string().valid(ROLES.STUDENT.toLowerCase(), ROLES.STAFF.toLowerCase()),
      then: Joi.required(),
      otherwise: Joi.forbidden()
    })
    .messages({
      'any.required': 'First name is required',
      'any.unknown': 'First name is not allowed for this role'
    }),

  lastName: Joi.string()
    .when('role', {
      is: Joi.string().valid(ROLES.STUDENT.toLowerCase(), ROLES.STAFF.toLowerCase()),
      then: Joi.required(),
      otherwise: Joi.forbidden()
    })
    .messages({
      'any.required': 'Last name is required',
      'any.unknown': 'Last name is not allowed for this role'
    }),

  universityId: Joi.string()
    .min(validationConfig.universityId.minLength)
    .max(validationConfig.universityId.maxLength)
    .when('role', {
      is: Joi.string().valid(ROLES.STUDENT.toLowerCase(), ROLES.STAFF.toLowerCase()),
      then: Joi.required(),
      otherwise: Joi.forbidden()
    })
    .messages({
      'any.required': 'University ID is required',
      'any.unknown': 'University ID is not allowed for this role',
      'string.min': `University ID must be at least ${validationConfig.universityId.minLength} characters`,
      'string.max': `University ID must not exceed ${validationConfig.universityId.maxLength} characters`
    }),

  companyName: Joi.string()
    .min(validationConfig.companyName.minLength)
    .max(validationConfig.companyName.maxLength)
    .when('role', {
      is: ROLES.VENDOR.toLowerCase(),
      then: Joi.required(),
      otherwise: Joi.forbidden()
    })
    .messages({
      'any.required': 'Company name is required',
      'any.unknown': 'Company name is not allowed for this role',
      'string.min': `Company name must be at least ${validationConfig.companyName.minLength} characters`,
      'string.max': `Company name must not exceed ${validationConfig.companyName.maxLength} characters`
    }),

  adminName: Joi.string()
    .when('role', {
      is: Joi.string().valid(ROLES.ADMIN.toLowerCase(), ROLES.EVENT_OFFICE.toLowerCase()),
      then: Joi.required(),
      otherwise: Joi.forbidden()
    })
    .messages({
      'any.required': 'Admin name is required',
      'any.unknown': 'Admin name is not allowed for this role'
    })
});

/**
 * Joi schema for login validation
 * Validates email, password, and optional rememberMe flag
 */
export const loginSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required'
    }),
  
  password: Joi.string()
    .required()
    .messages({
      'any.required': 'Password is required'
    }),
  
  rememberMe: Joi.boolean()
    .default(false)
});

