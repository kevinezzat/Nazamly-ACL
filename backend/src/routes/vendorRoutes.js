import express from 'express';

import { getUpcomingBazaarsHandler, applyForBooth, listVendorApplications, getBazaarBoothLayout, getPlatformBoothLayout, applyToLoyaltyProgramHandler, getVendorLoyaltyApplicationsHandler, getApprovedLoyaltyPartnersHandler, cancelLoyaltyProgramHandler, getVendorDocuments, updateVendorDocument, verifyAttendeeEntry, createPaymentIntentHandler, finalizePaymentHandler, confirmPaymentTestHandler, cancelBoothApplicationHandler, adminGetVendorDocuments } from '../controllers/vendorController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { uploadSingleImage, handleUploadError, uploadAttendeeDocuments } from '../middleware/uploadMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

// GET /api/vendor/verify-entry?token=...
// Verify booth attendee entry QR code (PUBLIC - no auth required)
// Used by security at university entrance to verify attendees belong to approved vendors
router.get('/verify-entry', verifyAttendeeEntry);

// GET /api/vendor/loyalty-program/partners
// Get all approved loyalty program partners (public - all authenticated users)
// Returns vendors with approved loyalty program status, discount rates, promo codes, and terms
router.get('/loyalty-program/partners', authenticate, getApprovedLoyaltyPartnersHandler);

// GET /api/vendor/bazaars
// Get a list of upcoming bazaars with pagination
// Query params: ?page=1&limit=10
// Only accessible by vendors
router.get('/bazaars', authenticate, authorize(ROLES.VENDOR), getUpcomingBazaarsHandler);

// GET /api/vendor/bazaars/:eventId/booths - layout & availability for a specific bazaar
router.get('/bazaars/:eventId/booths', authenticate, authorize(ROLES.VENDOR), getBazaarBoothLayout);

// GET /api/vendor/platform/booths - layout & availability for platform booths
router.get('/platform/booths', authenticate, authorize(ROLES.VENDOR), getPlatformBoothLayout);

// POST /api/vendor/apply - Unified application endpoint
// Apply for bazaar or platform booth based on body.type
// Examples:
// - POST /api/vendor/apply { type: "bazaar", eventId: "12345", attendees: [...], boothSize: "3x3m" }
// - POST /api/vendor/apply { type: "booth", attendees: [...], boothSize: "3x3m", setupDuration: 4, setupLocation: "Hall A" }
// Supports optional attendee ID uploads: attendeeIds[] files
// Only accessible by vendors
router.post('/applications', authenticate, authorize(ROLES.VENDOR), uploadAttendeeDocuments(), applyForBooth);

// GET /api/vendor/me/applications
// View vendor's booth applications with optional filters: ?status=pending&type=bazaar
// Only accessible by vendors - returns only the authenticated vendor's applications
router.get('/me/applications', authenticate, authorize(ROLES.VENDOR), listVendorApplications);

// DELETE /api/vendor/me/applications/:id
// Cancel a booth application (only if not paid yet)
// Only accessible by vendors
router.delete('/me/applications/:id', authenticate, authorize(ROLES.VENDOR), cancelBoothApplicationHandler);

// POST /api/vendor/applications/:id/payment-intent
// Create Stripe payment intent for booth participation fee
router.post('/applications/:id/payment-intent', authenticate, authorize(ROLES.VENDOR), createPaymentIntentHandler);

// POST /api/vendor/applications/:id/finalize-payment
// Finalize card payment for booth participation fee
router.post('/applications/:id/finalize-payment', authenticate, authorize(ROLES.VENDOR), finalizePaymentHandler);

// TODO: REMOVE BEFORE PRODUCTION DEPLOYMENT
// POST /api/vendor/applications/:id/test-confirm-payment
// Test endpoint to simulate Stripe card payment confirmation (DEVELOPMENT ONLY)
// This bypasses actual payment - frontend should use Stripe.js in production
if (process.env.NODE_ENV !== 'production') {
  router.post('/applications/:id/test-confirm-payment', authenticate, authorize(ROLES.VENDOR), confirmPaymentTestHandler);
}

// GET /api/vendor/me/documents
// Get vendor's uploaded documents (tax card, logo, profile picture)
// Only accessible by vendors
router.get('/me/documents', authenticate, authorize(ROLES.VENDOR), getVendorDocuments);

// GET /api/vendor/:vendorId/documents
// Admin / EventsOffice view of a vendor's uploaded documents
router.get('/:vendorId/documents', authenticate, authorize(ROLES.ADMIN, ROLES.EVENT_OFFICE), adminGetVendorDocuments);

// PUT /api/vendor/me/documents/:type
// Update a specific vendor document (taxCard, companyLogo, profilePicture)
// Only accessible by vendors
router.put('/me/documents/:type', authenticate, authorize(ROLES.VENDOR), uploadSingleImage('document'), handleUploadError, updateVendorDocument);
// POST /api/vendor/loyalty-program/apply
// Apply to GUC loyalty program
// Body: { discountRate, promoCode, termsAndConditions }
// Only accessible by vendors
router.post('/loyalty-program/apply', authenticate, authorize(ROLES.VENDOR), applyToLoyaltyProgramHandler);

// GET /api/vendor/loyalty-program/applications
// Get vendor's loyalty program applications
// Only accessible by vendors
router.get('/loyalty-program/applications', authenticate, authorize(ROLES.VENDOR), getVendorLoyaltyApplicationsHandler);

// DELETE /api/vendor/loyalty-program/cancel
// Cancel vendor's loyalty program participation
// Only accessible by vendors
router.delete('/loyalty-program/cancel', authenticate, authorize(ROLES.VENDOR), cancelLoyaltyProgramHandler);

export default router;