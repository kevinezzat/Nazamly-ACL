import EventRegistration from '../models/EventRegistration.js';
import Event from '../models/Event.js';
import User from '../models/User.js';
import Favorite from '../models/Favorite.js';
import mongoose from 'mongoose';
import * as walletService from './walletService.js';
import * as emailService from './emailService.js';
import * as rewardPointsService from './rewardPointsService.js';
import * as calendarService from './calendarService.js';
import * as waitlistService from './waitlistService.js';
import { notifyUserOfWalletRefund, notifyUserOfPointsAwarded, notifyUserOfPointsDeducted } from './notificationService.js';
import { getSocketIO } from '../socket/index.js';

/**
 * Register a user for an event (Workshop or Trip)
 * @param {string} eventId - Event ID
 * @param {string} userId - User ID
 * @param {Object} registrationData - User registration data
 * @returns {Promise<Object>} Created registration
 */
export const registerForEvent = async (eventId, userId, registrationData) => {
  // 1. Find the event
  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error('Event not found');
  }

  // 2. Check if event type supports registration
  const allowedTypes = ['Workshop', 'Trip', 'Bazaar', 'Booth'];
  if (!allowedTypes.includes(event.type)) {
    console.log(`❌ Registration failed: Event type ${event.type} not allowed`);
    throw new Error('Registration is only available for Workshops, Trips, Bazaars, and Booths');
  }

  // 3. Check if user has access to this event (role-based restriction)
  const user = await User.findById(userId);
  if (!user) {
    console.log(`❌ Registration failed: User ${userId} not found`);
    throw new Error('User not found');
  }
  
  if (!event.canUserAccess(user.role)) {
    console.log(`❌ Registration failed: User role ${user.role} cannot access event ${event.name}`);
    throw new Error('You do not have access to register for this event');
  }

  // 4. Check if event is published
  if (event.status !== 'Published') {
    console.log(`❌ Registration failed: Event ${event.name} status is ${event.status}, not Published`);
    throw new Error('Registration is only allowed for published events');
  }

  // 5. Check registration deadline (skip for Bazaar and Booth)
  if (!['Bazaar', 'Booth'].includes(event.type) && event.registrationDeadline && new Date() > new Date(event.registrationDeadline)) {
    console.log(`❌ Registration failed: Registration deadline passed for ${event.name}`);
    throw new Error('Registration deadline has passed');
  }

  // 6. Check if event has started (skip for Bazaar and Booth - allow registration even after start)
  if (!['Bazaar', 'Booth'].includes(event.type) && event.startDate && new Date() > new Date(event.startDate)) {
    console.log(`❌ Registration failed: Event ${event.name} has already started`);
    throw new Error('Cannot register for events that have already started');
  }

  // 7. Check if user is already registered
  const existingRegistration = await EventRegistration.findOne({
    event: eventId,
    user: userId,
    status: { $ne: 'Cancelled' }
  });

  if (existingRegistration) {
    throw new Error('You are already registered for this event');
  }

  // 7b. Check if user has a cancelled registration that can be reused
  const cancelledRegistration = await EventRegistration.findOne({
    event: eventId,
    user: userId,
    status: 'Cancelled'
  });

  // 8. Check capacity if specified
  if (event.capacity) {
    const currentRegistrations = await EventRegistration.countDocuments({
      event: eventId,
      status: 'Registered'
    });

    if (currentRegistrations >= event.capacity) {
      throw new Error('Event has reached maximum capacity');
    }
  }

  // 9. Handle payment based on event price
  let paymentDetails = null;
  
  if (event.price && event.price > 0) {
    // Paid event - requires payment
    const { paymentMethod, paymentIntentId } = registrationData;
    
    if (!paymentMethod) {
      throw new Error('Paid events require payment. Use POST /api/payments/stripe/intent for card payments or include paymentMethod: "Wallet" for wallet payments');
    }
    
    if (paymentMethod === 'Card') {
      throw new Error('Card payments must use POST /api/payments/stripe/finalize endpoint');
    }
    
    if (paymentMethod === 'Wallet') {
      // Process wallet payment atomically
      const session = await mongoose.startSession();
      session.startTransaction();
      
      try {
        // Deduct from wallet
        const { balanceAfter } = await walletService.deductFromWallet(
          userId,
          event.price,
          eventId,
          cancelledRegistration?._id || null, // Registration ID
          event.name,
          session
        );
        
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
            amount: event.price,
            method: 'Wallet',
            status: 'Completed',
            paidAt: new Date()
          };
          cancelledRegistration.status = 'Registered';
          cancelledRegistration.registeredAt = new Date();
          cancelledRegistration.cancelledAt = undefined;
          
          await cancelledRegistration.save({ session });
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
              amount: event.price,
              method: 'Wallet',
              status: 'Completed',
              paidAt: new Date()
            },
            status: 'Registered'
          });
          
          await registration.save({ session });
        }
        
        // Update transaction with registration ID
        // (Transaction was already created in deductFromWallet)
        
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
            amount: event.price,
            method: 'Wallet',
            paidAt: new Date(),
            transactionId: registration._id.toString()
          },
          registrationId: registration._id.toString()
        });
        
        // Award points immediately for Trips and Workshops
        let pointsResult = null;
        if (event.type === 'Trip' || event.type === 'Workshop') {
          const points = rewardPointsService.calculatePointsEarned(event.price);
          if (points > 0) {
            const eventTypeLabel = event.type.toLowerCase();
            pointsResult = await rewardPointsService.awardPoints(userId, points, {
              category: event.type === 'Trip' ? 'event' : 'workshop',
              description: `Registered for ${eventTypeLabel}: ${event.name}`,
              relatedEvent: event._id,
              amountSpent: event.price
            });
            
            // Mark points as awarded
            registration.pointsAwarded = true;
            await registration.save({ session });
          }
        }
        // Note: For other event types, points will be awarded when registration deadline passes
        
        await session.commitTransaction();
        
        // Return populated registration with wallet balance (after commit)
        const populatedRegistration = await EventRegistration.findById(registration._id)
          .populate('event', 'name type location startDate endDate price')
          .populate('user', 'email role');
        
        if (!populatedRegistration) {
          throw new Error('Registration not found after creation');
        }
        
        populatedRegistration._doc.walletBalance = balanceAfter;
        
        // Send notification about points awarded (after commit to ensure consistency)
        if ((event.type === 'Trip' || event.type === 'Workshop') && pointsResult) {
          try {
            const points = rewardPointsService.calculatePointsEarned(event.price);
            if (points > 0) {
              const category = event.type === 'Trip' ? 'event' : 'workshop';
              const notification = await notifyUserOfPointsAwarded(userId, points, event.name, category);
              
              // Emit socket notification to user in real-time
              const io = getSocketIO();
              if (io && notification) {
                io.to(userId.toString()).emit('notification', {
                  _id: notification._id,
                  type: 'points_awarded',
                  message: notification.message,
                  points: points,
                  category: category,
                  read: false,
                  createdAt: notification.createdAt
                });
                
                // Emit reward points update to refresh navbar/UI
                const updatedPoints = await rewardPointsService.getUserRewardPoints(userId);
                io.to(userId.toString()).emit('rewardPointsUpdate', {
                  points: updatedPoints.points,
                  totalEarned: updatedPoints.totalEarned,
                  tier: updatedPoints.tier
                });
              }
            }
          } catch (notifError) {
            console.error(`Failed to send points notification for ${event.type.toLowerCase()}:`, notifError);
            // Don't fail if notification fails
          }
        }
        
        // Sync to Google Calendar (async, non-blocking)
        try {
          console.log(`🔄 Attempting to sync event to Google Calendar for user ${userId}...`);
          const calendarResult = await calendarService.createCalendarEvent(userId, {
            title: event.name,
            name: event.name,
            description: event.description,
            location: event.location,
            startDate: event.startDate,
            endDate: event.endDate,
            type: event.type,
            price: event.price
          });
          
          if (calendarResult?.calendarEventId) {
            registration.googleCalendarEventId = calendarResult.calendarEventId;
            registration.googleCalendarSynced = true;
            await registration.save();
            console.log(`✅ Event synced to Google Calendar: ${calendarResult.calendarEventId}`);
          } else {
            console.log(`⚠️ Calendar sync returned null - user may not have calendar connected`);
          }
        } catch (calendarError) {
          console.error('❌ Error syncing to Google Calendar:', calendarError.message);
          console.error('   Stack:', calendarError.stack);
          // Don't fail the registration if calendar sync fails
        }
        
        return populatedRegistration;
        
      } catch (error) {
        await session.abortTransaction();
        throw error;
      } finally {
        session.endSession();
      }
    }
  }

  // 10. Free event - create or reuse registration without payment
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
    cancelledRegistration.paymentDetails = null;
    cancelledRegistration.status = 'Registered';
    cancelledRegistration.registeredAt = new Date();
    cancelledRegistration.cancelledAt = undefined;
    
    await cancelledRegistration.save();
    registration = cancelledRegistration;
  } else {
    // Create new registration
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
      paymentDetails: null,
      status: 'Registered'
    });

    await registration.save();
  }

  // Return populated registration
  const populatedRegistration = await EventRegistration.findById(registration._id)
    .populate('event', 'name type location startDate endDate price')
    .populate('user', 'email role');
  
  // Sync to Google Calendar (async, non-blocking)
  try {
    console.log(`🔄 Attempting to sync event to Google Calendar for user ${userId}...`);
    const calendarResult = await calendarService.createCalendarEvent(userId, {
      title: event.name,
      name: event.name,
      description: event.description,
      location: event.location,
      startDate: event.startDate,
      endDate: event.endDate,
      type: event.type,
      price: event.price
    });
    
    if (calendarResult?.calendarEventId) {
      registration.googleCalendarEventId = calendarResult.calendarEventId;
      registration.googleCalendarSynced = true;
      await registration.save();
      console.log(`✅ Event synced to Google Calendar: ${calendarResult.calendarEventId}`);
    } else {
      console.log(`⚠️ Calendar sync returned null - user may not have calendar connected`);
    }
  } catch (calendarError) {
    console.error('❌ Error syncing to Google Calendar:', calendarError.message);
    console.error('   Stack:', calendarError.stack);
    // Don't fail the registration if calendar sync fails
  }
  
  return populatedRegistration;
};

/**
 * Cancel an event registration
 * @param {string} eventId - Event ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Updated registration
 */
export const cancelRegistration = async (eventId, userId) => {
  const registration = await EventRegistration.findOne({
    event: eventId,
    user: userId,
    status: 'Registered'
  });

  if (!registration) {
    throw new Error('No active registration found for this event');
  }

  // Find event
  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error('Event not found');
  }

  // Check if event has already started
  if (event.startDate && new Date() > new Date(event.startDate)) {
    throw new Error('Cannot cancel registration for events that have already started');
  }

  // Check 14-day cancellation policy
  const daysUntilEvent = Math.ceil(
    (new Date(event.startDate) - new Date()) / (1000 * 60 * 60 * 24)
  );

  if (daysUntilEvent < 14) {
    throw new Error(
      'Cancellations must be made at least 14 days before the event. No refund available.'
    );
  }

  // Process refund if payment was made
  if (registration.paymentDetails && registration.paymentDetails.amount > 0) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Cancel registration
      registration.status = 'Cancelled';
      registration.cancelledAt = new Date();
      registration.paymentDetails.status = 'Refunded';
      registration.paymentDetails.refundedAt = new Date();
      await registration.save({ session });

      // Refund to wallet (regardless of original payment method)
      const { balanceAfter } = await walletService.creditToWallet(
        userId,
        registration.paymentDetails.amount,
        eventId,
        registration._id,
        event.name,
        `Refund for cancelling ${event.name}`,
        session
      );

      await session.commitTransaction();

      // Send notification about the wallet refund
      try {
        await notifyUserOfWalletRefund(
          userId,
          event.name,
          registration.paymentDetails.amount,
          eventId
        );
      } catch (notifError) {
        // Log but don't fail the refund if notification fails
        console.error('Failed to send wallet refund notification:', notifError);
      }

      // For Trips and Workshops: Deduct points if they were awarded (since they award points immediately)
      console.log('[CANCELLATION] Event type:', event.type, 'Points awarded:', registration.pointsAwarded);
      if ((event.type === 'Trip' || event.type === 'Workshop') && registration.pointsAwarded) {
        try {
          const pointsToDeduct = rewardPointsService.calculatePointsEarned(registration.paymentDetails.amount);
          console.log('[CANCELLATION] Deducting points:', pointsToDeduct);
          if (pointsToDeduct > 0) {
            const eventTypeLabel = event.type.toLowerCase();
            const category = event.type === 'Trip' ? 'event_cancellation' : 'event_cancellation';
            const deductResult = await rewardPointsService.deductPoints(userId, pointsToDeduct, {
              category: category,
              description: `Cancelled ${eventTypeLabel} registration: ${event.name}`,
              relatedEvent: event._id
            });
            console.log('[CANCELLATION] Points deducted, sending notification...');
            
            // Send notification about points deduction
            const notifCategory = event.type === 'Trip' ? 'trip' : 'event';
            const notification = await notifyUserOfPointsDeducted(userId, pointsToDeduct, event.name, notifCategory);
            console.log('[CANCELLATION] Notification sent successfully');
            
            // Emit socket notification and points update to user in real-time
            const io = getSocketIO();
            if (io && notification) {
              io.to(userId.toString()).emit('notification', {
                _id: notification._id,
                type: 'points_deducted',
                message: notification.message,
                points: pointsToDeduct,
                category: notifCategory,
                read: false,
                createdAt: notification.createdAt
              });
              
              // Emit reward points update to refresh navbar/UI
              const updatedPoints = await rewardPointsService.getUserRewardPoints(userId);
              io.to(userId.toString()).emit('rewardPointsUpdate', {
                points: updatedPoints.points,
                totalEarned: updatedPoints.totalEarned,
                tier: updatedPoints.tier
              });
            }
          }
        } catch (pointsError) {
          console.error(`Failed to deduct points for ${event.type.toLowerCase()} cancellation:`, pointsError);
          // Don't fail the cancellation if points deduction fails
        }
      }
      // Note: For other event types, points are only deducted if they were already awarded (after registration deadline passed)
      // Since cancellation is only allowed 14+ days before event, points won't have been awarded yet for other events

      // TODO: Send refund confirmation email
      // await emailService.sendRefundConfirmation({
      //   to: registration.registrationData.email,
      //   firstName: registration.registrationData.firstName,
      //   eventName: event.name,
      //   refundAmount: registration.paymentDetails.amount,
      //   newBalance: balanceAfter
      // });

      // Return populated registration with refund info
      const populatedRegistration = await EventRegistration.findById(registration._id)
        .populate('event', 'name type location startDate endDate')
        .populate('user', 'email role');

      if (!populatedRegistration) {
        throw new Error('Registration not found after cancellation');
      }

      populatedRegistration._doc.refundAmount = registration.paymentDetails.amount;
      populatedRegistration._doc.walletBalance = balanceAfter;

      // Delete from Google Calendar (async, non-blocking)
      if (registration.googleCalendarEventId) {
        try {
          await calendarService.deleteCalendarEvent(userId, registration.googleCalendarEventId);
          console.log(`✅ Event removed from Google Calendar: ${registration.googleCalendarEventId}`);
        } catch (calendarError) {
          console.error('Error removing event from Google Calendar:', calendarError);
          // Don't fail the cancellation if calendar deletion fails
        }
      }

      // Notify waitlisted users after successful cancellation
      try {
        await waitlistService.notifyAndClearWaitlist(eventId);
      } catch (waitlistError) {
        console.error('Failed to notify waitlist:', waitlistError);
        // Don't fail the cancellation if waitlist notification fails
      }

      return populatedRegistration;

    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  } else {
    // Free event - just cancel
    await registration.cancel();

    const populatedRegistration = await EventRegistration.findById(registration._id)
      .populate('event', 'name type location startDate endDate')
      .populate('user', 'email role');

    // Delete from Google Calendar (async, non-blocking)
    if (registration.googleCalendarEventId) {
      try {
        await calendarService.deleteCalendarEvent(userId, registration.googleCalendarEventId);
        console.log(`✅ Event removed from Google Calendar: ${registration.googleCalendarEventId}`);
      } catch (calendarError) {
        console.error('Error removing event from Google Calendar:', calendarError);
        // Don't fail the cancellation if calendar deletion fails
      }
    }

    // Notify waitlisted users after successful cancellation
    try {
      await waitlistService.notifyAndClearWaitlist(eventId);
    } catch (waitlistError) {
      console.error('Failed to notify waitlist:', waitlistError);
      // Don't fail the cancellation if waitlist notification fails
    }

    return populatedRegistration;
  }
};

/**
 * Get user's registrations with pagination
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Registrations with pagination
 */
export const getUserRegistrations = async (userId, options = {}) => {
  const {
    page = 1,
    limit = 10,
    status,
    eventId
  } = options;

  const skip = (page - 1) * limit;

  const filter = { user: userId };

  if (status) {
    filter.status = status;
  }

  if (eventId) {
    filter.event = eventId;
  }

  const registrations = await EventRegistration.find(filter)
    .populate({
      path: 'event',
      select: 'name type location startDate endDate price capacity professorName heroImage imageUrl description registrationDeadline budget fundingSource creator',
      populate: { path: 'creator', select: 'firstName lastName email role' }
    })
    .sort({ registeredAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  // Attach isFavorite status
  if (userId && registrations.length > 0) {
    const eventIds = registrations.map(r => r.event?._id).filter(Boolean);
    const favorites = await Favorite.find({ user: userId, event: { $in: eventIds } }).select('event');
    const favoriteEventIds = new Set(favorites.map(f => f.event.toString()));
    
    registrations.forEach(reg => {
      if (reg.event) {
        reg.event.isFavorite = favoriteEventIds.has(reg.event._id.toString());
        // Also attach the favorite object structure expected by some frontend components
        if (reg.event.isFavorite) {
          reg.event.__favorite = { event: { _id: reg.event._id } };
        }
      }
    });
  }

  const totalCount = await EventRegistration.countDocuments(filter);

  return {
    registrations,
    pagination: {
      total: totalCount,
      page,
      limit,
      pages: Math.ceil(totalCount / limit),
      hasNextPage: page < Math.ceil(totalCount / limit),
      hasPrevPage: page > 1
    }
  };
};

/**
 * Get all registrations for an event (EventOffice/Admin only)
 * @param {string} eventId - Event ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Registrations with pagination
 */
export const getEventRegistrations = async (eventId, options = {}) => {
  const {
    page = 1,
    limit = 10,
    status
  } = options;

  const skip = (page - 1) * limit;

  const filter = { event: eventId };

  if (status) {
    filter.status = status;
  }

  const registrations = await EventRegistration.find(filter)
    .populate('user', 'email role firstName lastName universityId')
    .sort({ registeredAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const totalCount = await EventRegistration.countDocuments(filter);

  // Get registration stats
  const stats = await EventRegistration.aggregate([
    { $match: { event: eventId } },
    { $group: {
      _id: '$status',
      count: { $sum: 1 }
    }}
  ]);

  const registrationStats = {
    total: totalCount,
    registered: stats.find(s => s._id === 'Registered')?.count || 0,
    cancelled: stats.find(s => s._id === 'Cancelled')?.count || 0,
    attended: stats.find(s => s._id === 'Attended')?.count || 0,
    noShow: stats.find(s => s._id === 'NoShow')?.count || 0
  };

  return {
    registrations,
    stats: registrationStats,
    pagination: {
      total: totalCount,
      page,
      limit,
      pages: Math.ceil(totalCount / limit),
      hasNextPage: page < Math.ceil(totalCount / limit),
      hasPrevPage: page > 1
    }
  };
};

/**
 * Check if a user is registered for an event
 * @param {string} eventId - Event ID
 * @param {string} userId - User ID
 * @returns {Promise<Object|null>} Registration or null
 */
export const checkRegistration = async (eventId, userId) => {
  return await EventRegistration.findOne({
    event: eventId,
    user: userId,
    status: { $ne: 'Cancelled' }
  })
  .populate('event', 'name type location startDate endDate')
  .lean();
};

/**
 * Rate an event that the user attended
 * @param {string} eventId - Event ID
 * @param {string} userId - User ID
 * @param {number} rating - Rating value (1-5)
 * @param {string} review - Optional review text
 * @returns {Promise<Object>} Updated registration with rating
 */
export const rateEvent = async (eventId, userId, rating, review = null) => {
  // 1. Find the registration
  const registration = await EventRegistration.findOne({
    event: eventId,
    user: userId
  });

  if (!registration) {
    throw new Error('You are not registered for this event');
  }

  // 2. Check if registration is cancelled
  if (registration.status === 'Cancelled') {
    throw new Error('Cannot rate an event you cancelled');
  }

  // 3. Check if event has ended
  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error('Event not found');
  }

  if (event.endDate && new Date() < new Date(event.endDate)) {
    throw new Error('Cannot rate an event that has not ended yet');
  }

  // 4. Check if user already rated
  if (registration.rating) {
    throw new Error('You have already rated this event. Each user can only rate once.');
  }

  // 5. Update registration with rating
  registration.rating = rating;
  registration.review = review || null;
  registration.ratedAt = new Date();
  await registration.save();

  // 6. Update event's average rating
  await updateEventRating(eventId);

  // 7. Return populated registration
  return await EventRegistration.findById(registration._id)
    .populate('event', 'name type location startDate endDate averageRating totalRatings')
    .populate('user', 'email role firstName lastName');
};

/**
 * Update event's average rating and total ratings count
 * @param {string} eventId - Event ID
 * @returns {Promise<void>}
 */
export const updateEventRating = async (eventId) => {
  const ratings = await EventRegistration.aggregate([
    { 
      $match: { 
        event: eventId,
        rating: { $ne: null }
      }
    },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        totalRatings: { $sum: 1 }
      }
    }
  ]);

  if (ratings.length > 0) {
    await Event.findByIdAndUpdate(eventId, {
      averageRating: Math.round(ratings[0].averageRating * 10) / 10, // Round to 1 decimal
      totalRatings: ratings[0].totalRatings
    });
  } else {
    await Event.findByIdAndUpdate(eventId, {
      averageRating: 0,
      totalRatings: 0
    });
  }
};

/**
 * Get all ratings for an event
 * @param {string} eventId - Event ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Ratings with pagination
 */
export const getEventRatings = async (eventId, options = {}) => {
  const {
    page = 1,
    limit = 10
  } = options;

  const skip = (page - 1) * limit;

  const ratings = await EventRegistration.find({
    event: eventId,
    rating: { $ne: null }
  })
  .populate('user', 'firstName lastName role')
  .select('rating review ratedAt registrationData')
  .sort({ ratedAt: -1 })
  .skip(skip)
  .limit(limit)
  .lean();

  const totalCount = await EventRegistration.countDocuments({
    event: eventId,
    rating: { $ne: null }
  });

  return {
    ratings,
    pagination: {
      total: totalCount,
      page,
      limit,
      pages: Math.ceil(totalCount / limit),
      hasNextPage: page < Math.ceil(totalCount / limit),
      hasPrevPage: page > 1
    }
  };
};
