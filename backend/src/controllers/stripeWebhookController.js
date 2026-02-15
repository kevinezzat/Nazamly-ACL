import * as stripeService from '../services/stripeService.js';
import * as walletService from '../services/walletService.js';
import * as rewardPointsService from '../services/rewardPointsService.js';
import Event from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import User from '../models/User.js';

/**
 * Handle Stripe webhook events (SAFETY NET)
 * POST /api/webhooks/stripe
 * Public endpoint - secured by signature verification
 */
export const handleStripeWebhook = async (req, res) => {
  const signature = req.headers['stripe-signature'];
  
  try {
    // Verify webhook signature (security check)
    const event = stripeService.constructWebhookEvent(
      req.body,
      signature
    );
    
    console.log(`Received webhook event: ${event.type}`);
    
    // Handle successful payment
    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object;
      
      console.log(`Processing payment_intent.succeeded: ${paymentIntent.id}`);
      
      // Check if registration already exists (finalize API might have created it)
      const existingRegistration = await EventRegistration.findOne({
        'paymentDetails.transactionId': paymentIntent.id
      });
      
      if (existingRegistration) {
        console.log(`✅ Registration already exists (finalize succeeded): ${existingRegistration._id}`);
        return res.status(200).json({ received: true, message: 'Registration already processed' });
      }
      
      // EDGE CASE: Finalize never called or failed - create registration now!
      console.log('⚠️  Creating registration via webhook (finalize failed or not called)');
      
      try {
        // Extract metadata
        const eventId = paymentIntent.metadata.eventId;
        const userId = paymentIntent.metadata.userId;
        const registrationData = JSON.parse(paymentIntent.metadata.registrationData);
        
        // Find event
        const event = await Event.findById(eventId);
        if (!event) {
          console.error(`Event not found: ${eventId}`);
          return res.status(200).json({ received: true, message: 'Event not found' });
        }
        
        // Create registration
        const registration = new EventRegistration({
          event: eventId,
          user: userId,
          registrationData: {
            firstName: registrationData.firstName,
            lastName: registrationData.lastName,
            email: registrationData.email,
            universityId: registrationData.universityId,
            role: registrationData.role
          },
          paymentDetails: {
            amount: paymentIntent.amount / 100, // Convert from cents
            method: 'Card',
            transactionId: paymentIntent.id,
            status: 'Completed',
            paidAt: new Date()
          },
          status: 'Registered'
        });
        
        await registration.save();
        
        // Create transaction record for audit trail
        const user = await User.findById(userId);
        if (user) {
          await walletService.createTransaction(
            userId,
            'PAYMENT',
            -(paymentIntent.amount / 100),
            `Paid for ${event.name} via Card (webhook recovery)`,
            {
              event: eventId,
              registration: registration._id,
              eventName: event.name,
              paymentMethod: 'Card'
            },
            user.walletBalance,
            user.walletBalance,
            null
          );
        }
        
        console.log(`✅ Registration created via webhook: ${registration._id}`);
        
        // Note: Points will be awarded when cancellation deadline passes (14 days before event)
        
        // TODO: Send email notification to user about successful registration
        // This is especially important for webhook recovery cases
        // await emailService.sendRegistrationConfirmation({
        //   to: registrationData.email,
        //   firstName: registrationData.firstName,
        //   eventName: event.name,
        //   registrationId: registration._id
        // });
        
      } catch (createError) {
        console.error('Error creating registration from webhook:', createError);
        // Still return 200 to prevent Stripe from retrying
        // Log this for manual investigation
        return res.status(200).json({ 
          received: true, 
          message: 'Error processing webhook',
          error: createError.message 
        });
      }
    }
    
    // Acknowledge receipt of webhook
    res.status(200).json({ received: true });
    
  } catch (error) {
    console.error('Webhook signature verification failed:', error);
    // Return 400 for signature verification failures
    return res.status(400).json({ 
      error: 'Webhook signature verification failed',
      message: error.message 
    });
  }
};
