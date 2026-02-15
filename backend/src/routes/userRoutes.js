import express from 'express';
import * as userController from '../controllers/userController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { uploadSingleImage, handleUploadError } from '../middleware/uploadMiddleware.js';
import { validateGetAllUsers } from '../validators/userValidator.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

/**
 * @route   GET /api/users/me
 * @desc    Get current user profile
 * @access  Authenticated users
 */
router.get(
    '/me',
    authenticate,
    userController.getCurrentUserProfile
);

/**
 * @route   GET /api/users
 * @desc    Get all users with pagination, filtering, and sorting
 * @access  Admin only
 * @query   page - Page number (default: 1)
 * @query   limit - Items per page (default: 10)
 * @query   role - Filter by role
 * @query   status - Filter by status (Active, Blocked)
 * @query   sortBy - Sort field (createdAt, email)
 * @query   sortOrder - Sort order (asc, desc)
 */
router.get(
    '/',
    authenticate,
    authorize(ROLES.ADMIN),
    validateGetAllUsers,
    userController.getAllUsers
);

/**
 * @route   POST /api/users/me/profile-picture
 * @desc    Upload profile picture
 * @access  Authenticated users
 */
router.post(
    '/me/profile-picture',
    authenticate,
    uploadSingleImage('profilePicture'),
    handleUploadError,
    userController.uploadProfilePicture
);

/**
 * @route   DELETE /api/users/me/profile-picture
 * @desc    Delete profile picture
 * @access  Authenticated users
 */
router.delete(
    '/me/profile-picture',
    authenticate,
    userController.deleteProfilePicture
);

/**
 * @route   PATCH /api/users/:userId/role
 * @desc    Update user role
 * @access  Admin only
 */
router.patch(
    '/:userId/role',
    authenticate,
    authorize(ROLES.ADMIN),
    userController.updateUserRole
);

/**
 * @route   PATCH /api/users/:userId/status
 * @desc    Update user status
 * @access  Admin only
 */
router.patch(
    '/:userId/status',
    authenticate,
    authorize(ROLES.ADMIN),
    userController.updateUserStatus
);

/**
 * @route   DELETE /api/users/:userId
 * @desc    Delete user (soft delete)
 * @access  Admin only
 */
router.delete(
    '/:userId',
    authenticate,
    authorize(ROLES.ADMIN),
    userController.deleteUser
);

export default router;

