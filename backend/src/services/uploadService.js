/**
 * Upload Service
 * General service for handling file uploads to Cloudinary
 * This service can be reused across different features (profiles, events, vendors, etc.)
 */

import { uploadToCloudinary, deleteFromCloudinary, extractPublicId } from '../config/cloudinary.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Get max file size from environment or use default (5MB)
const MAX_FILE_SIZE_MB = parseInt(process.env.MAX_FILE_SIZE_MB) || 5;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

/**
 * Upload categories/folders for organizing uploads in Cloudinary
 */
export const UPLOAD_FOLDERS = {
    PROFILE_PICTURES: 'nazamly/profile-pictures',
    EVENT_IMAGES: 'nazamly/events',
    VENDOR_IMAGES: 'nazamly/vendors',
    BOOTH_IMAGES: 'nazamly/booths',
    GENERAL: 'nazamly/general'
};

/**
 * Predefined image transformations for different use cases
 */
export const IMAGE_TRANSFORMATIONS = {
    PROFILE: [
        { width: 500, height: 500, crop: 'fill', gravity: 'face' },
        { quality: 'auto' },
        { fetch_format: 'auto' }
    ],
    EVENT_THUMBNAIL: [
        { width: 800, height: 450, crop: 'fill' },
        { quality: 'auto' },
        { fetch_format: 'auto' }
    ],
    EVENT_HERO: [
        { width: 1920, height: 1080, crop: 'fill' },
        { quality: 'auto' },
        { fetch_format: 'auto' }
    ],
    VENDOR_LOGO: [
        { width: 400, height: 400, crop: 'fill' },
        { quality: 'auto' },
        { fetch_format: 'auto' }
    ],
    GENERAL: [
        { width: 1200, crop: 'limit' },
        { quality: 'auto' },
        { fetch_format: 'auto' }
    ]
};

/**
 * Upload a single image to Cloudinary
 * @param {Buffer} fileBuffer - Image file buffer from multer
 * @param {Object} options - Upload options
 * @param {string} options.folder - Cloudinary folder (use UPLOAD_FOLDERS constants)
 * @param {string} options.publicId - Custom public ID (optional, auto-generated if not provided)
 * @param {Array} options.transformation - Image transformations (use IMAGE_TRANSFORMATIONS constants)
 * @param {Object} options.additionalOptions - Any additional Cloudinary upload options
 * @returns {Promise<Object>} Upload result with url and publicId
 */
export const uploadImage = async (fileBuffer, options = {}) => {
    const {
        folder = UPLOAD_FOLDERS.GENERAL,
        publicId,
        transformation = IMAGE_TRANSFORMATIONS.GENERAL,
        additionalOptions = {}
    } = options;

    const uploadOptions = {
        folder,
        transformation,
        resource_type: 'image',
        ...additionalOptions
    };

    // Add public_id if provided
    if (publicId) {
        uploadOptions.public_id = publicId;
    }

    const result = await uploadToCloudinary(fileBuffer, uploadOptions);

    return {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
        format: result.format,
        bytes: result.bytes
    };
};

/**
 * Upload multiple images to Cloudinary
 * @param {Array<Buffer>} fileBuffers - Array of image file buffers
 * @param {Object} options - Upload options (same as uploadImage)
 * @returns {Promise<Array<Object>>} Array of upload results
 */
export const uploadMultipleImages = async (fileBuffers, options = {}) => {
    const uploadPromises = fileBuffers.map(buffer => uploadImage(buffer, options));
    return Promise.all(uploadPromises);
};

/**
 * Delete an image from Cloudinary
 * @param {string} publicId - Public ID of the image to delete
 * @returns {Promise<Object>} Deletion result
 */
export const deleteImage = async (publicId) => {
    if (!publicId) {
        throw new Error('Public ID is required for deletion');
    }

    const result = await deleteFromCloudinary(publicId);
    
    if (result.result !== 'ok' && result.result !== 'not found') {
        throw new Error(`Failed to delete image: ${result.result}`);
    }

    return result;
};

/**
 * Delete multiple images from Cloudinary
 * @param {Array<string>} publicIds - Array of public IDs to delete
 * @returns {Promise<Array<Object>>} Array of deletion results
 */
export const deleteMultipleImages = async (publicIds) => {
    const deletePromises = publicIds.filter(id => id).map(id => deleteImage(id));
    return Promise.all(deletePromises);
};

/**
 * Replace an existing image with a new one
 * Deletes the old image and uploads the new one
 * @param {Buffer} newFileBuffer - New image file buffer
 * @param {string} oldPublicId - Public ID of the old image to replace
 * @param {Object} options - Upload options for the new image
 * @returns {Promise<Object>} Upload result for the new image
 */
export const replaceImage = async (newFileBuffer, oldPublicId, options = {}) => {
    // Upload new image first
    const uploadResult = await uploadImage(newFileBuffer, options);

    // Delete old image if it exists (don't fail if deletion fails)
    if (oldPublicId) {
        try {
            await deleteImage(oldPublicId);
        } catch (error) {
            console.error('Error deleting old image during replacement:', error);
            // Continue even if deletion fails
        }
    }

    return uploadResult;
};

/**
 * Extract public ID from a Cloudinary URL
 * @param {string} url - Cloudinary image URL
 * @returns {string|null} Public ID or null if invalid
 */
export const getPublicIdFromUrl = (url) => {
    return extractPublicId(url);
};

/**
 * Validate file buffer
 * @param {Buffer} fileBuffer - File buffer to validate
 * @throws {Error} If validation fails
 */
export const validateFileBuffer = (fileBuffer) => {
    if (!fileBuffer) {
        throw new Error('File buffer is required');
    }

    if (!Buffer.isBuffer(fileBuffer)) {
        throw new Error('Invalid file buffer');
    }

    if (fileBuffer.length === 0) {
        throw new Error('File buffer is empty');
    }

    // Check file size using environment variable
    if (fileBuffer.length > MAX_FILE_SIZE_BYTES) {
        throw new Error(`File size exceeds ${MAX_FILE_SIZE_MB}MB limit`);
    }
};

/**
 * Generate a unique public ID for uploads
 * @param {string} prefix - Prefix for the public ID (e.g., 'user', 'event', 'vendor')
 * @param {string} identifier - Unique identifier (e.g., user ID, event ID)
 * @returns {string} Generated public ID
 */
export const generatePublicId = (prefix, identifier) => {
    const timestamp = Date.now();
    return `${prefix}_${identifier}_${timestamp}`;
};
