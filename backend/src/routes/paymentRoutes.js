import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import ROLES from '../constants/roles.js';
import {
  createStripeIntentHandler,
  finalizeStripeRegistration
} from '../controllers/paymentController.js';

const router = express.Router();

// All payment routes require authentication
router.use(authenticate);

// Create Stripe payment intent for event registration
router.post(
  '/stripe/intent/:eventId',
  authorize(ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR),
  createStripeIntentHandler
);

// Finalize Stripe payment and create registration (FAST PATH)
router.post(
  '/stripe/finalize',
  authorize(ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR),
  finalizeStripeRegistration
);

export default router;
