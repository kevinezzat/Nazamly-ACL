/**
 * Upload Middleware
 * Configures Multer for file uploads
 */

import multer from 'multer';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Get max file size from environment or use default (5MB)
const MAX_FILE_SIZE_MB = parseInt(process.env.MAX_FILE_SIZE_MB) || 5;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

// Configure storage to use memory storage (for direct upload to Cloudinary)
const storage = multer.memoryStorage();

// File filter to accept images and PDFs for vendor documents
const fileFilter = (req, file, cb) => {
    // Accept images and PDFs
    const allowedMimeTypes = [
        'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', // Images
        'application/pdf' // PDF for tax card
    ];
    
    // Specific validation based on field name
    if (file.fieldname === 'taxCard') {
        // Tax card should be PDF or image
        if (allowedMimeTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Tax card must be a PDF or image file (JPEG, PNG, GIF, WebP).'), false);
        }
    } else if (file.fieldname === 'companyLogo' || file.fieldname === 'profilePicture') {
        // Logo and profile picture should be images only
        const imageMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (imageMimeTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error(`${file.fieldname} must be an image file (JPEG, PNG, GIF, WebP).`), false);
        }
    } else if (file.fieldname === 'attendeeIds') {
        // Attendee IDs can be images or PDFs
        if (allowedMimeTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Attendee ID must be a PDF or image file (JPEG, PNG, GIF, WebP).'), false);
        }
    } else {
        // Default: accept images only
        const imageMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (imageMimeTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed.'), false);
        }
    }
};

// Configure multer
const upload = multer({
    storage: storage,
    limits: {
        fileSize: MAX_FILE_SIZE_BYTES, // Use environment variable
    },
    fileFilter: fileFilter
});

/**
 * Middleware for single image upload
 * @param {string} fieldName - Name of the form field
 */
export const uploadSingleImage = (fieldName = 'image') => {
    return upload.single(fieldName);
};

/**
 * Middleware for multiple image uploads
 * @param {string} fieldName - Name of the form field
 * @param {number} maxCount - Maximum number of files
 */
export const uploadMultipleImages = (fieldName = 'images', maxCount = 10) => {
    return upload.array(fieldName, maxCount);
};

/**
 * Middleware for vendor signup with multiple file fields (optional)
 * Handles: taxCard, companyLogo, profilePicture
 * Works with both multipart/form-data and application/json
 */
export const uploadVendorDocuments = () => {
    return (req, res, next) => {
        // Check if the request is multipart/form-data
        if (!req.is('multipart/form-data')) {
            // If not multipart, skip multer and continue
            return next();
        }
        
        // Use multer for multipart requests
        const uploadFields = upload.fields([
            { name: 'taxCard', maxCount: 1 },
            { name: 'companyLogo', maxCount: 1 },
            { name: 'profilePicture', maxCount: 1 }
        ]);
        
        uploadFields(req, res, next);
    };
};

/**
 * Middleware for booth/bazaar applications with attendee ID uploads
 * Handles multiple ID documents for up to 5 attendees
 */
export const uploadAttendeeDocuments = () => {
    // Use .any() to accept attendeeIds files along with any text fields (type, eventId, attendees, boothSize, etc.)
    // Files will be in req.files array, text fields in req.body
    return upload.any();
};

/**
 * Error handler for multer errors (optional - only for multipart requests)
 */
export const handleUploadError = (err, req, res, next) => {
    // Only handle multer errors
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                message: `File size too large. Maximum size is ${MAX_FILE_SIZE_MB}MB.`
            });
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return res.status(400).json({
                success: false,
                message: 'Too many files or unexpected field name.'
            });
        }
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }
    
    if (err && err.message && err.message.includes('file type')) {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }
    
    // If not a multer error, continue to next middleware
    next(err);
};

export default upload;
