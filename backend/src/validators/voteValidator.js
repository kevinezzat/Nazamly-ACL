import Joi from 'joi';

/**
 * Validation schema for casting a vote
 */
export const castVoteSchema = Joi.object({
  poll: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'Invalid poll ID format',
      'any.required': 'Poll ID is required'
    }),

  votedForApplication: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'Invalid application ID format',
      'any.required': 'Application ID is required'
    })
});
