import express from 'express';
import { signup, login, logout, verifyEmail } from '../controllers/authController.js';
import { uploadVendorDocuments, handleUploadError } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// POST /api/auth/signup
// Role should be passed in request body: Student, Vendor, Staff
// For vendors: requires taxCard, companyLogo files (multipart/form-data)
// For other roles: uses application/json
router.post('/signup', uploadVendorDocuments(), handleUploadError, signup);

// POST /api/auth/login
router.post('/login', login);

// POST /api/auth/logout
router.post('/logout', logout);

// GET /api/auth/verify-email?token=<token>
// Verify email using token from verification link
router.get('/verify-email', verifyEmail);

export default router;