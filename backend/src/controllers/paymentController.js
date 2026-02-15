import * as stripeService from '../services/stripeService.js';
import * as walletService from '../services/walletService.js';
import * as emailService from '../services/emailService.js';
import * as rewardPointsService from '../services/rewardPointsService.js';
import Event from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import User from '../models/User.js';
import { eventIdParamSchema, finalizeStripePaymentSchema } from '../validators/paymentValidator.js';

/**
 * Create Stripe payment intent for event registration
 * POST /api/payments/stripe/intent/:eventId
 * Allowed roles: Student, Staff, TA, Professor
 */
export const createStripeIntentHandler = async (req, res) => {
  try {
    // Validate event ID
    const { error: paramError } = eventIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    const { eventId } = req.params;
    const userId = req.user._id?.toString() || req.user.id;
    const userRole = req.user.role;

    // Find event
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if event has a price
    if (!event.price || event.price <= 0) {
      return res.status(400).json({ message: 'This event is free. No payment required.' });
    }

    // Check if event is published
    if (event.status !== 'Published') {
      return res.status(400).json({ message: 'Cannot register for unpublished events' });
    }

    // Check if user already registered
    const existingRegistration = await EventRegistration.findOne({
      event: eventId,
      user: userId,
      status: { $ne: 'Cancelled' }
    });

    if (existingRegistration) {
      return res.status(400).json({ message: 'You are already registered for this event' });
    }

    // Get user data for metadata
    const userData = {
      userId: userId,
      eventId: eventId,
      eventName: event.name,
      firstName: req.user.firstName || '',
      lastName: req.user.lastName || '',
      email: req.user.email,
      universityId: req.user.universityId || '',
      role: userRole
    };

    // Create payment intent with Stripe
    const paymentIntent = await stripeService.createPaymentIntent(
      event.price,
      process.env.STRIPE_CURRENCY || 'usd',
      userData
    );

    res.status(200).json({
      message: 'Payment intent created successfully',
      clientSecret: paymentIntent.clientSecret,
      paymentIntentId: paymentIntent.paymentIntentId,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      eventName: event.name
    });

  } catch (error) {
    console.error('Error creating payment intent:', error);
    res.status(500).json({ 
      message: error.message || 'Failed to create payment intent' 
    });
  }
};

/**
 * Finalize Stripe payment and create registration (FAST PATH)
 * POST /api/payments/stripe/finalize
 * Allowed roles: Student, Staff, TA, Professor
 */
export const finalizeStripeRegistration = async (req, res) => {
  try {
    // Validate request body
    const { error, value } = finalizeStripePaymentSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const { paymentIntentId } = value;
    const userId = req.user._id?.toString() || req.user.id;

    // Retrieve and verify payment intent from Stripe
    const paymentIntent = await stripeService.retrievePaymentIntent(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ 
        message: 'Payment not completed. Status: ' + paymentIntent.status 
      });
    }

    // Check if registration already exists (webhook might have created it)
    const existingRegistration = await EventRegistration.findOne({
      'paymentDetails.transactionId': paymentIntentId
    }).populate('event', 'name type location startDate endDate price');

    if (existingRegistration) {
      return res.status(200).json({
        message: 'Registration already processed',
        registration: existingRegistration
      });
    }

    // Extract metadata from payment intent
    const eventId = paymentIntent.metadata.eventId;
    const registrationData = JSON.parse(paymentIntent.metadata.registrationData);

    // Find event
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check for cancelled registration to reuse
    const cancelledRegistration = await EventRegistration.findOne({
      event: eventId,
      user: userId,
      status: 'Cancelled'
    });

    let registration;
    
    if (cancelledRegistration) {
      // Reuse cancelled registration
      cancelledRegistration.registrationData = {
        firstName: registrationData.firstName,
        lastName: registrationData.lastName,
        email: registrationData.email,
        universityId: registrationData.universityId,
        role: registrationData.role
      };
      cancelledRegistration.paymentDetails = {
        amount: paymentIntent.amount / 100, // Convert from cents
        method: 'Card',
        transactionId: paymentIntentId,
        status: 'Completed',
        paidAt: new Date()
      };
      cancelledRegistration.status = 'Registered';
      cancelledRegistration.registeredAt = new Date();
      cancelledRegistration.cancelledAt = undefined;
      
      await cancelledRegistration.save();
      registration = cancelledRegistration;
    } else {
      // Create new registration with payment details
      registration = new EventRegistration({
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
          transactionId: paymentIntentId,
          status: 'Completed',
          paidAt: new Date()
        },
        status: 'Registered'
      });

      await registration.save();
    }

    // Create transaction record for audit trail (non-wallet payment, just logging)
    const user = await User.findById(userId);
    await walletService.createTransaction(
      userId,
      'PAYMENT',
      -(paymentIntent.amount / 100),
      `Paid for ${event.name} via Card`,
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

    // Populate registration
    const populatedRegistration = await EventRegistration.findById(registration._id)
      .populate('event', 'name type location startDate endDate price')
      .populate('user', 'email role firstName lastName');

    // Send payment receipt email
    await emailService.sendPaymentReceiptEmail({
      to: registrationData.email,
      firstName: registrationData.firstName,
      event: {
        name: event.name,
        type: event.type,
        startDate: event.startDate,
        location: event.location
      },
      payment: {
        amount: paymentIntent.amount / 100,
        method: 'Card',
        paidAt: new Date(),
        transactionId: paymentIntentId
      },
      registrationId: registration._id.toString()
    });

    // Note: Points will be awarded when cancellation deadline passes (14 days before event)

    res.status(201).json({
      message: 'Registration completed successfully',
      registration: populatedRegistration,
      paymentIntentId: paymentIntentId
    });

  } catch (error) {
    console.error('Error finalizing Stripe registration:', error);
    res.status(500).json({ 
      message: error.message || 'Failed to finalize registration' 
    });
  }
};
