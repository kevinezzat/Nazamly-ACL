/**
 * Cloudinary Configuration
 * Sets up Cloudinary for image uploads
 */

import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Validate Cloudinary configuration
 * @returns {boolean} True if configuration is valid
 */
export const isCloudinaryConfigured = () => {
    const { cloud_name, api_key, api_secret } = cloudinary.config();
    return !!(cloud_name && api_key && api_secret);
};

/**
 * Upload an image to Cloudinary
 * @param {string} fileBuffer - Buffer of the file to upload
 * @param {Object} options - Upload options
 * @returns {Promise<Object>} Cloudinary upload result
 */
export const uploadToCloudinary = async (fileBuffer, options = {}) => {
    if (!isCloudinaryConfigured()) {
        throw new Error('Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in your .env file.');
    }

    return new Promise((resolve, reject) => {
        const uploadOptions = {
            folder: options.folder || 'nazamly/profile-pictures',
            resource_type: options.resource_type || 'auto', // auto, image, video, raw
            ...options
        };

        // Apply transformations only for images
        if (options.resource_type !== 'raw' && !options.transformation) {
            uploadOptions.transformation = [
                { width: 500, height: 500, crop: 'fill', gravity: 'face' },
                { quality: 'auto' },
                { fetch_format: 'auto' }
            ];
        }

        const uploadStream = cloudinary.uploader.upload_stream(
            uploadOptions,
            (error, result) => {
                if (error) {
                    reject(error);
                } else {
                    resolve(result);
                }
            }
        );

        uploadStream.end(fileBuffer);
    });
};

/**
 * Upload vendor documents to Cloudinary with appropriate settings
 * @param {Buffer} fileBuffer - File buffer
 * @param {string} fileType - Type of file (taxCard, companyLogo, profilePicture)
 * @param {string} vendorId - Vendor ID for folder organization
 * @returns {Promise<Object>} Upload result
 */
export const uploadVendorDocument = async (fileBuffer, fileType, vendorId) => {
    const baseFolder = `nazamly/vendors/${vendorId}`;
    
    const uploadOptions = {
        folder: `${baseFolder}/${fileType}`,
    };

    // Configure based on file type
    switch (fileType) {
        case 'taxCard':
            uploadOptions.resource_type = 'auto'; // Handles both images and PDFs
            uploadOptions.transformation = []; // No transformation for documents
            break;
        case 'companyLogo':
            uploadOptions.resource_type = 'image';
            uploadOptions.transformation = [
                { width: 200, height: 200, crop: 'fit' },
                { quality: 'auto' },
                { fetch_format: 'auto' }
            ];
            break;
        case 'profilePicture':
            uploadOptions.resource_type = 'image';
            uploadOptions.transformation = [
                { width: 500, height: 500, crop: 'fill', gravity: 'face' },
                { quality: 'auto' },
                { fetch_format: 'auto' }
            ];
            break;
        default:
            uploadOptions.resource_type = 'auto';
    }

    return uploadToCloudinary(fileBuffer, uploadOptions);
};

/**
 * Upload attendee ID documents to Cloudinary
 * @param {Buffer} fileBuffer - File buffer
 * @param {string} applicationId - Application ID
 * @param {number} attendeeIndex - Index of the attendee
 * @param {string} mimeType - MIME type of the file
 * @returns {Promise<Object>} Upload result
 */
export const uploadAttendeeIdDocument = async (fileBuffer, applicationId, attendeeIndex, mimeType = 'image/jpeg') => {
    const isPdf = mimeType === 'application/pdf';
    
    const uploadOptions = {
        folder: `nazamly/booth-applications/${applicationId}/attendees`,
        resource_type: isPdf ? 'raw' : 'image',
        public_id: `attendee_${attendeeIndex}_id_${Date.now()}`
    };

    // Add image transformations only for image files
    if (!isPdf) {
        uploadOptions.transformation = [
            { width: 800, height: 600, crop: 'limit' },
            { quality: 'auto' },
            { fetch_format: 'auto' }
        ];
    }

    return uploadToCloudinary(fileBuffer, uploadOptions);
};

/**
 * Delete an image from Cloudinary
 * @param {string} publicId - Public ID of the image to delete
 * @returns {Promise<Object>} Cloudinary deletion result
 */
export const deleteFromCloudinary = async (publicId) => {
    if (!isCloudinaryConfigured()) {
        throw new Error('Cloudinary is not configured.');
    }

    try {
        const result = await cloudinary.uploader.destroy(publicId);
        return result;
    } catch (error) {
        console.error('Error deleting from Cloudinary:', error);
        throw error;
    }
};

/**
 * Extract public ID from Cloudinary URL
 * @param {string} url - Cloudinary image URL
 * @returns {string|null} Public ID or null if invalid URL
 */
export const extractPublicId = (url) => {
    if (!url) return null;
    
    try {
        // Example URL: https://res.cloudinary.com/demo/image/upload/v1234567890/nazamly/profile-pictures/user123.jpg
        const parts = url.split('/');
        const uploadIndex = parts.indexOf('upload');
        
        if (uploadIndex === -1) return null;
        
        // Get everything after 'upload/vXXXXXXXXXX/' or 'upload/'
        let pathAfterUpload = parts.slice(uploadIndex + 1).join('/');
        
        // Remove version number if present (v1234567890)
        pathAfterUpload = pathAfterUpload.replace(/^v\d+\//, '');
        
        // Remove file extension
        const publicId = pathAfterUpload.replace(/\.[^/.]+$/, '');
        
        return publicId;
    } catch (error) {
        console.error('Error extracting public ID:', error);
        return null;
    }
};

export default cloudinary;
