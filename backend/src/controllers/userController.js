import * as userService from '../services/userService.js';
import User from '../models/User.js';
import { 
    replaceImage, 
    deleteImage, 
    validateFileBuffer,
    generatePublicId,
    UPLOAD_FOLDERS,
    IMAGE_TRANSFORMATIONS 
} from '../services/uploadService.js';

/**
 * Get current user profile
 * @route GET /api/users/me
 * @access Authenticated users
 */
export const getCurrentUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            user: user
        });
    } catch (error) {
        console.error('Error fetching current user:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch user profile',
            error: error.message
        });
    }
};

/**
 * Get all users with pagination, filtering, and sorting
 * @route GET /api/users
 * @access Admin only
 */
export const getAllUsers = async (req, res) => {
    try {
        const options = {
            page: req.query.page,
            limit: req.query.limit,
            role: req.query.role,
            status: req.query.status,
            search: req.query.search,
            sortBy: req.query.sortBy,
            sortOrder: req.query.sortOrder,
            excludeUserId: req.user._id // Exclude caller from results
        };

        const result = await userService.getAllUsers(options);

        res.status(200).json({
            success: true,
            data: result.users,
            pagination: result.pagination
        });
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch users',
            error: error.message
        });
    }
};

/**
 * Update user role
 * @route PATCH /api/users/:userId/role
 * @access Admin only
 */
export const updateUserRole = async (req, res) => {
    try {
        const { userId } = req.params;
        const { role } = req.body;

        if (!role) {
            return res.status(400).json({
                success: false,
                message: 'Role is required'
            });
        }

        const updatedUser = await userService.updateUser(
            userId,
            { role },
            { allowRoleUpdate: true }
        );

        res.status(200).json({
            success: true,
            message: 'User role updated successfully',
            data: updatedUser
        });
    } catch (error) {
        console.error('Error updating user role:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update user role',
            error: error.message
        });
    }
};

/**
 * Update user status
 * @route PATCH /api/users/:userId/status
 * @access Admin only
 */
export const updateUserStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        const { status } = req.body;

        if (!status) {
            return res.status(400).json({
                success: false,
                message: 'Status is required'
            });
        }

        const updatedUser = await userService.updateUser(
            userId,
            { status },
            { allowStatusUpdate: true }
        );

        res.status(200).json({
            success: true,
            message: 'User status updated successfully',
            data: updatedUser
        });
    } catch (error) {
        console.error('Error updating user status:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update user status',
            error: error.message
        });
    }
};

/**
 * Delete user (soft delete)
 * @route DELETE /api/users/:userId
 * @access Admin only
 */
export const deleteUser = async (req, res) => {
    try {
        const { userId } = req.params;

        // Prevent admin from deleting themselves
        if (req.user._id.toString() === userId) {
            return res.status(403).json({
                success: false,
                message: 'You cannot delete your own account'
            });
        }

        const user = await userService.getUserById(userId);
        
        // Soft delete the user
        await userService.updateUser(userId, { deletedAt: new Date() });

        res.status(200).json({
            success: true,
            message: 'User deleted successfully',
            data: {
                id: user._id,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete user',
            error: error.message
        });
    }
};

/**
 * Upload profile picture
 * @route POST /api/users/profile-picture
 * @access Authenticated users
 */
export const uploadProfilePicture = async (req, res) => {
    try {
        // Check if file was uploaded
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please upload an image file'
            });
        }

        // Validate file buffer
        validateFileBuffer(req.file.buffer);

        // Get current user to check for existing profile picture
        const currentUser = await userService.getUserById(req.user._id);

        // Upload to Cloudinary (replaces old image if exists)
        const uploadResult = await replaceImage(
            req.file.buffer,
            currentUser.profilePicture?.publicId,
            {
                folder: UPLOAD_FOLDERS.PROFILE_PICTURES,
                publicId: generatePublicId('user', req.user._id),
                transformation: IMAGE_TRANSFORMATIONS.PROFILE
            }
        );

        // Update user in database with new profile picture
        const updatedUser = await userService.updateUserProfile(req.user._id, {
            profilePicture: {
                url: uploadResult.url,
                publicId: uploadResult.publicId
            }
        });

        res.status(200).json({
            success: true,
            message: 'Profile picture uploaded successfully',
            data: {
                profilePicture: updatedUser.profilePicture
            }
        });
    } catch (error) {
        console.error('Error uploading profile picture:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to upload profile picture',
            error: error.message
        });
    }
};

/**
 * Delete profile picture
 * @route DELETE /api/users/profile-picture
 * @access Authenticated users
 */
export const deleteProfilePicture = async (req, res) => {
    try {
        // Get current user to check for existing profile picture
        const currentUser = await userService.getUserById(req.user._id);

        // Check if user has a profile picture
        if (!currentUser.profilePicture?.publicId) {
            return res.status(400).json({
                success: false,
                message: 'User does not have a profile picture'
            });
        }

        // Delete from Cloudinary
        await deleteImage(currentUser.profilePicture.publicId);

        // Remove profile picture from database using $unset operator
        await User.findByIdAndUpdate(
            req.user._id,
            { $unset: { profilePicture: 1 } },
            { new: true }
        );

        res.status(200).json({
            success: true,
            message: 'Profile picture deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting profile picture:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete profile picture',
            error: error.message
        });
    }
};

