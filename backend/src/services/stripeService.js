import Stripe from 'stripe';
import dotenv from 'dotenv';

dotenv.config();

let stripe;

/**
 * Initialize Stripe with secret key
 */
export const initializeStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY is not configured in environment variables');
  }
  
  if (!stripe) {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2024-11-20.acacia', // Use latest Stripe API version
    });
  }
  
  return stripe;
};

/**
 * Create a payment intent for Stripe checkout
 * @param {number} amount - Amount in dollars (will be converted to cents)
 * @param {string} currency - Currency code (default: usd)
 * @param {object} metadata - Additional data for webhook recovery
 * @returns {Promise<object>} Payment intent with client secret
 */
export const createPaymentIntent = async (amount, currency = 'usd', metadata = {}) => {
  try {
    const stripeInstance = initializeStripe();
    
    // Convert amount to cents (Stripe requires smallest currency unit)
    const amountInCents = Math.round(amount * 100);
    
    const paymentIntent = await stripeInstance.paymentIntents.create({
      amount: amountInCents,
      currency: currency.toLowerCase(),
      metadata: {
        ...metadata,
        // Store registration data as JSON string for webhook recovery
        registrationData: JSON.stringify({
          firstName: metadata.firstName,
          lastName: metadata.lastName,
          email: metadata.email,
          universityId: metadata.universityId,
          role: metadata.role
        })
      },
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: 'never', // Disable redirect-based payment methods
      },
    });
    
    return {
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: amount,
      currency: currency
    };
  } catch (error) {
    console.error('Error creating payment intent:', error);
    throw new Error(`Failed to create payment intent: ${error.message}`);
  }
};

/**
 * Retrieve a payment intent to verify its status
 * @param {string} paymentIntentId - Stripe payment intent ID
 * @returns {Promise<object>} Payment intent details
 */
export const retrievePaymentIntent = async (paymentIntentId) => {
  try {
    const stripeInstance = initializeStripe();
    
    const paymentIntent = await stripeInstance.paymentIntents.retrieve(paymentIntentId);
    
    return paymentIntent;
  } catch (error) {
    console.error('Error retrieving payment intent:', error);
    throw new Error(`Failed to retrieve payment intent: ${error.message}`);
  }
};

/**
 * Confirm a payment intent with test card (DEVELOPMENT/TESTING ONLY)
 * WARNING: This bypasses actual payment - only use in development
 * @param {string} paymentIntentId - Stripe payment intent ID
 * @returns {Promise<object>} Confirmed payment intent
 */
export const confirmPaymentIntentForTesting = async (paymentIntentId) => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('This function is not available in production');
  }

  try {
    const stripeInstance = initializeStripe();
    
    // Use Stripe test card to simulate payment
    const paymentIntent = await stripeInstance.paymentIntents.confirm(paymentIntentId, {
      payment_method: 'pm_card_visa', // Stripe test card
    });
    
    return paymentIntent;
  } catch (error) {
    console.error('Error confirming payment intent:', error);
    throw new Error(`Failed to confirm payment intent: ${error.message}`);
  }
};

/**
 * Construct and verify webhook event from Stripe
 * @param {Buffer} payload - Raw request body
 * @param {string} signature - Stripe signature header
 * @returns {object} Verified Stripe event
 */
export const constructWebhookEvent = (payload, signature) => {
  try {
    const stripeInstance = initializeStripe();
    
    if (!process.env.STRIPE_WEBHOOK_SECRET) {
      throw new Error('STRIPE_WEBHOOK_SECRET is not configured');
    }
    
    const event = stripeInstance.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
    
    return event;
  } catch (error) {
    console.error('Webhook signature verification failed:', error);
    throw new Error(`Webhook verification failed: ${error.message}`);
  }
};

/**
 * Get Stripe publishable key for frontend
 * @returns {string} Publishable key
 */
export const getPublishableKey = () => {
  return process.env.STRIPE_PUBLISHABLE_KEY || '';
};
