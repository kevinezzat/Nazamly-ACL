import express from 'express';
import { handleStripeWebhook } from '../controllers/stripeWebhookController.js';

const router = express.Router();

// Stripe webhook endpoint
// IMPORTANT: This route uses raw body parsing (not JSON)
// Must be mounted BEFORE express.json() middleware in app.js
// No authentication - secured by signature verification
router.post(
  '/stripe',
  express.raw({ type: 'application/json' }),
  handleStripeWebhook
);

export default router;
