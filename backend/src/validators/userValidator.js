import { body, query, validationResult } from 'express-validator';
import { ROLE_VALUES } from '../constants/roles.js';
import { USER_STATUS_VALUES } from '../constants/statuses.js';

/**
 * Middleware to validate get all users query parameters
 */
export const validateGetAllUsers = [
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
    
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100'),
    
    query('role')
        .optional()
        .isIn(ROLE_VALUES)
        .withMessage(`Role must be one of: ${ROLE_VALUES.join(', ')}`),
    
    query('status')
        .optional()
        .isIn(USER_STATUS_VALUES)
        .withMessage(`Status must be one of: ${USER_STATUS_VALUES.join(', ')}`),
    
    query('search')
        .optional()
        .isString()
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('Search must be between 1 and 100 characters'),
    
    query('sortBy')
        .optional()
        .isIn(['createdAt', 'alphabetical'])
        .withMessage('SortBy must be either createdAt or alphabetical'),

    query('sortOrder')
        .optional()
        .isIn(['asc', 'desc'])
        .withMessage('SortOrder must be either asc or desc'),
    
    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }
        next();
    }
];
