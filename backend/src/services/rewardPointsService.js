import { RewardPoints, RewardPointsTransaction } from '../models/RewardPoints.js';
import User from '../models/User.js';
import mongoose from 'mongoose';
import * as walletService from './walletService.js';
import * as notificationService from './notificationService.js';
import { getSocketIO } from '../socket/index.js';

/**
 * Calculate points earned based on amount spent
 * Default rate: 10 points per 100 EGP
 */
export const calculatePointsEarned = (amount, rate = 10) => {
  if (!amount || amount <= 0) return 0;
  return Math.floor((amount / 100) * rate);
};

/**
 * Get user's reward points balance and tier information
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Points balance and tier info
 */
export const getUserRewardPoints = async (userId) => {
  const rewardPoints = await RewardPoints.getOrCreateForUser(userId);
  const tierInfo = rewardPoints.getTierInfo();

  return {
    points: rewardPoints.totalPoints,
    totalEarned: rewardPoints.totalEarned,
    totalRedeemed: rewardPoints.totalRedeemed,
    tier: tierInfo.tier,
    nextTier: tierInfo.nextTier,
    pointsToNextTier: tierInfo.pointsToNextTier,
    lastEarnedAt: rewardPoints.lastEarnedAt,
    lastRedeemedAt: rewardPoints.lastRedeemedAt
  };
};

/**
 * Get user's reward points transaction history
 * @param {string} userId - User ID
 * @param {Object} filters - Query filters
 * @returns {Promise<Object>} Transactions and pagination
 */
export const getUserRewardPointsHistory = async (userId, filters = {}) => {
  const {
    page = 1,
    limit = 10,
    type = '',
    category = '',
    startDate,
    endDate
  } = filters;

  const query = { user: userId };

  if (type) {
    query.type = type;
  }

  if (category) {
    query.category = category;
  }

  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  const skip = (page - 1) * limit;

  const [transactions, total] = await Promise.all([
    RewardPointsTransaction.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('relatedEvent', 'name type')
      .populate('relatedGymSession', 'title type')
      .populate('relatedCourtReservation', 'courtName date')
      .lean(),
    RewardPointsTransaction.countDocuments(query)
  ]);

  return {
    transactions,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      hasPrevPage: page > 1
    }
  };
};

/**
 * Get user's reward points statistics
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Statistics
 */
export const getUserRewardPointsStats = async (userId) => {
  const rewardPoints = await RewardPoints.getOrCreateForUser(userId);

  // Get this month's earnings
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const thisMonthTransactions = await RewardPointsTransaction.find({
    user: userId,
    type: 'earn',
    createdAt: { $gte: startOfMonth }
  });

  const thisMonthEarned = thisMonthTransactions.reduce((sum, t) => sum + t.points, 0);

  return {
    totalEarned: rewardPoints.totalEarned,
    totalRedeemed: rewardPoints.totalRedeemed,
    currentBalance: rewardPoints.totalPoints,
    thisMonthEarned
  };
};

/**
 * Award points to user (for purchases)
 * @param {string} userId - User ID
 * @param {number} points - Points to award
 * @param {Object} transactionData - Transaction metadata
 * @returns {Promise<Object>} Updated points and transaction
 */
export const awardPoints = async (userId, points, transactionData) => {
  const rewardPoints = await RewardPoints.getOrCreateForUser(userId);
  const result = await rewardPoints.addPoints(points, transactionData);

  return {
    points: result.points,
    transaction: result.transaction,
    tier: rewardPoints.tier
  };
};

/**
 * Calculate redemption value in EGP
 * @param {number} points - Points to redeem
 * @param {string} redemptionType - Type of redemption
 * @returns {number} Value in EGP or percentage
 */
const calculateRedemptionValue = (points, redemptionType) => {
  switch (redemptionType) {
    case 'wallet_credit':
      // Standard rate: 100 pts = 10 EGP
      // Bonus: 500+ points get 20% extra (12 EGP per 100 pts)
      if (points >= 500) {
        return (points / 100) * 12;
      }
      return points / 10;

    case 'discount_coupon':
      // Return discount percentage
      if (points >= 500) return 20; // 20% off
      if (points >= 200) return 15; // 15% off
      if (points >= 100) return 10; // 10% off
      return 0;

    case 'special_reward':
      // Free event registration (up to 150 EGP)
      if (points >= 1000) return 150;
      return 0;

    default:
      return 0;
  }
};

/**
 * Get minimum points required for redemption type
 */
const getMinimumPointsRequired = (redemptionType) => {
  switch (redemptionType) {
    case 'wallet_credit':
      return 100; // Minimum 100 points (10 EGP)
    case 'discount_coupon':
      return 100; // Minimum 100 points (10% off)
    case 'special_reward':
      return 1000; // Minimum 1000 points (free event up to 150 EGP)
    default:
      return 0;
  }
};

/**
 * Redeem user's points
 * @param {string} userId - User ID
 * @param {number} points - Points to redeem
 * @param {string} redemptionType - Type of redemption
 * @param {string} description - Optional description
 * @returns {Promise<Object>} Redemption result
 */
export const redeemUserPoints = async (userId, points, redemptionType, description = '') => {
  const rewardPoints = await RewardPoints.getOrCreateForUser(userId);

  // Check if user has enough points
  if (rewardPoints.totalPoints < points) {
    throw new Error(`Insufficient points. You have ${rewardPoints.totalPoints} points but need ${points} points.`);
  }

  // Check minimum points for redemption type
  const minRequired = getMinimumPointsRequired(redemptionType);
  if (points < minRequired) {
    throw new Error(`Minimum ${minRequired} points required for ${redemptionType.replace('_', ' ')}`);
  }

  // Calculate redemption value
  const redemptionValue = calculateRedemptionValue(points, redemptionType);

  if (redemptionValue === 0) {
    throw new Error('Invalid redemption configuration');
  }

  // Create redemption description
  let finalDescription = description || `Redeemed ${points} points`;
  if (redemptionType === 'wallet_credit') {
    finalDescription = `Wallet Credit: ${redemptionValue} EGP`;
  } else if (redemptionType === 'discount_coupon') {
    finalDescription = `Discount Coupon: ${redemptionValue}% off`;
  } else if (redemptionType === 'special_reward') {
    finalDescription = `Free Event Registration (up to ${redemptionValue} EGP)`;
  }

  // Start a transaction for wallet_credit redemption
  if (redemptionType === 'wallet_credit') {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Redeem points
      const result = await rewardPoints.redeemPoints(points, {
        category: redemptionType,
        description: finalDescription,
        redemptionValue
      });

      // Credit wallet with the redemption value
      await walletService.creditToWallet(
        userId,
        redemptionValue,
        null, // No event ID
        null, // No registration ID
        'Reward Points Redemption',
        `Redeemed ${points} reward points for ${redemptionValue} EGP wallet credit`,
        session
      );

      await session.commitTransaction();

      return {
        points: result.points,
        transaction: result.transaction,
        tier: rewardPoints.tier,
        redemptionValue,
        redemptionType
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  } else {
    // For non-wallet redemptions, just redeem points
    const result = await rewardPoints.redeemPoints(points, {
      category: redemptionType,
      description: finalDescription,
      redemptionValue
    });

    return {
      points: result.points,
      transaction: result.transaction,
      tier: rewardPoints.tier,
      redemptionValue,
      redemptionType
    };
  }
};

/**
 * Award points for event/workshop registration
 * @param {string} userId - User ID
 * @param {number} amountSpent - Amount spent in EGP
 * @param {string} eventId - Event ID
 * @param {string} eventType - Event type (event, workshop)
 * @param {string} eventName - Event name
 * @returns {Promise<Object>} Points awarded
 */
export const awardPointsForEvent = async (userId, amountSpent, eventId, eventType, eventName) => {
  const points = calculatePointsEarned(amountSpent);
  
  if (points === 0) {
    return { points: 0, awarded: false };
  }

  const result = await awardPoints(userId, points, {
    category: eventType === 'Workshop' ? 'workshop' : 'event',
    description: `Registered for ${eventName}`,
    relatedEvent: eventId,
    amountSpent
  });

  return {
    ...result,
    pointsEarned: points,
    awarded: true
  };
};

/**
 * Award points for gym session registration
 * @param {string} userId - User ID
 * @param {number} amountSpent - Amount spent in EGP
 * @param {string} sessionId - Gym session ID
 * @param {string} sessionName - Session name
 * @returns {Promise<Object>} Points awarded
 */
export const awardPointsForGym = async (userId, amountSpent, sessionId, sessionName) => {
  const points = calculatePointsEarned(amountSpent);
  
  if (points === 0) {
    return { points: 0, awarded: false };
  }

  const result = await awardPoints(userId, points, {
    category: 'gym',
    description: `Gym Session: ${sessionName}`,
    relatedGymSession: sessionId,
    amountSpent
  });

  return {
    ...result,
    pointsEarned: points,
    awarded: true
  };
};

/**
 * Award points for court reservation
 * @param {string} userId - User ID
 * @param {number} amountSpent - Amount spent in EGP
 * @param {string} reservationId - Court reservation ID
 * @param {string} courtName - Court name
 * @returns {Promise<Object>} Points awarded
 */
export const awardPointsForCourt = async (userId, amountSpent, reservationId, courtName) => {
  const points = calculatePointsEarned(amountSpent);
  
  if (points === 0) {
    return { points: 0, awarded: false };
  }

  const result = await awardPoints(userId, points, {
    category: 'court',
    description: `Court Reservation: ${courtName}`,
    relatedCourtReservation: reservationId,
    amountSpent
  });

  return {
    ...result,
    pointsEarned: points,
    awarded: true
  };
};

/**
 * Award points for ushering registration
 * @param {string} userId - User ID
 * @param {string} applicationId - Ushering application ID
 * @param {string} eventName - Event name
 * @returns {Promise<Object>} Points awarded
 */
export const awardPointsForUshering = async (userId, applicationId, eventName) => {
  // Fixed 50 points for ushering registration (similar to gym sessions)
  const points = 50;

  const result = await awardPoints(userId, points, {
    category: 'ushering',
    description: `Ushering Application: ${eventName}`,
    relatedUsheringApplication: applicationId,
    amountSpent: 0 // No payment for ushering
  });

  return {
    ...result,
    pointsEarned: points,
    awarded: true
  };
};

/**
 * Deduct points from user (for cancellations)
 * @param {string} userId - User ID
 * @param {number} points - Points to deduct
 * @param {Object} transactionData - Transaction metadata
 * @returns {Promise<Object>} Updated points and transaction
 */
export const deductPoints = async (userId, points, transactionData) => {
  const rewardPoints = await RewardPoints.getOrCreateForUser(userId);
  
  // Use the new deductPointsForCancellation method which reduces both totalPoints and totalEarned
  const result = await rewardPoints.deductPointsForCancellation(points, transactionData);

  return {
    points: result.points,
    transaction: result.transaction,
    tier: rewardPoints.tier,
    pointsDeducted: result.actualDeduction,
    deducted: result.actualDeduction > 0
  };
};

/**
 * Deduct points for event cancellation
 * @param {string} userId - User ID
 * @param {number} amountSpent - Amount that was spent in EGP
 * @param {string} eventId - Event ID
 * @param {string} eventName - Event name
 * @returns {Promise<Object>} Points deducted
 */
export const deductPointsForEvent = async (userId, amountSpent, eventId, eventName) => {
  const points = calculatePointsEarned(amountSpent);
  
  if (points === 0) {
    return { points: 0, deducted: false };
  }

  const result = await deductPoints(userId, points, {
    category: 'event_cancellation',
    description: `Cancelled registration for ${eventName}`,
    relatedEvent: eventId
  });

  return {
    ...result,
    pointsDeducted: points,
    deducted: true
  };
};

/**
 * Deduct points for gym session cancellation
 * @param {string} userId - User ID
 * @param {number} points - Fixed points to deduct (50)
 * @param {string} sessionId - Gym session ID
 * @param {string} sessionName - Session name
 * @returns {Promise<Object>} Points deducted
 */
export const deductPointsForGym = async (userId, points, sessionId, sessionName) => {
  const result = await deductPoints(userId, points, {
    category: 'gym_cancellation',
    description: `Cancelled gym session: ${sessionName}`,
    relatedGymSession: sessionId
  });

  return {
    ...result,
    pointsDeducted: points,
    deducted: true
  };
};

/**
 * Award points for events past cancellation deadline
 * Should be called periodically (e.g., every 15 minutes via cron job)
 * Awards points when cancellation is no longer possible (14 days before event)
 * @returns {Promise<Object>} Summary of points awarded
 */
export const awardPointsForPastCancellationEvents = async () => {
  const EventRegistration = (await import('../models/EventRegistration.js')).default;
  const Event = (await import('../models/Event.js')).default;

  const now = new Date();
  const fourteenDaysFromNow = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  
  // Find all paid event registrations where:
  // 1. Event is less than 14 days away (cancellation no longer allowed)
  // 2. Registration is active
  // 3. Points haven't been awarded yet
  const registrations = await EventRegistration.find({
    status: 'Registered',
    pointsAwarded: false,
    'paymentDetails.amount': { $gt: 0 } // Only paid events
  }).populate('event', 'name type price startDate');

  let totalAwarded = 0;
  let usersAwarded = 0;
  let registrationsProcessed = 0;

  for (const registration of registrations) {
    if (!registration.event || !registration.event.startDate) continue;
    
    const eventStartDate = new Date(registration.event.startDate);
    const daysUntilEvent = Math.ceil((eventStartDate - now) / (1000 * 60 * 60 * 24));
    
    // Award points if event is less than 14 days away (cancellation deadline passed)
    if (daysUntilEvent < 14) {
      try {
        const points = calculatePointsEarned(registration.paymentDetails.amount);
        
        if (points > 0) {
          await awardPoints(registration.user, points, {
            category: registration.event.type === 'Workshop' ? 'workshop' : 'event',
            description: `Registration confirmed (non-refundable): ${registration.event.name}`,
            relatedEvent: registration.event._id,
            amountSpent: registration.paymentDetails.amount
          });

          // Mark points as awarded
          registration.pointsAwarded = true;
          await registration.save();

          totalAwarded += points;
          usersAwarded++;
        }
        
        registrationsProcessed++;
      } catch (error) {
        console.error(`Error awarding points for event registration ${registration._id}:`, error);
      }
    }
  }

  return { totalAwarded, usersAwarded, registrationsProcessed };
};

/**
 * Award points for started gym sessions
 * Should be called periodically (e.g., every 15 minutes via cron job)
 * Awards points when registration closes (1 hour before session starts)
 * @returns {Promise<Object>} Summary of points awarded
 */
export const awardPointsForStartedGymSessions = async () => {
  const GymRegistration = (await import('../models/GymRegistration.js')).default;
  const GymSession = (await import('../models/GymSession.js')).default;

  const now = new Date();
  
  // Registration closes 1 hour before session starts
  // Find sessions where registration has closed (within next 24 hours and past 2 hours)
  // This ensures we catch sessions at the exact moment registration closes
  const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
  const twentyFourHoursFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  
  const sessions = await GymSession.find({
    date: { $gte: twoHoursAgo, $lte: twentyFourHoursFromNow }
  });

  let totalAwarded = 0;
  let usersAwarded = 0;
  let sessionsProcessed = 0;

  for (const session of sessions) {
    const sessionTime = new Date(session.date);
    const oneHourBeforeSession = new Date(sessionTime.getTime() - 60 * 60 * 1000);
    
    // Only award if registration has closed (current time >= 1 hour before session)
    if (now >= oneHourBeforeSession) {
      // Find all active registrations for this session that haven't received points yet
      const registrations = await GymRegistration.find({
        gymSession: session._id,
        status: 'Registered',
        pointsAwarded: false
      });

      if (registrations.length > 0) {
        sessionsProcessed++;
        
        for (const registration of registrations) {
          try {
            // Award 50 points
            await awardPoints(registration.user, 50, {
              category: 'gym',
              description: `Gym session registration confirmed: ${session.type || 'Session'}`,
              relatedGymSession: session._id
            });

            // Mark points as awarded
            registration.pointsAwarded = true;
            await registration.save();

            // Create notification for the user
            const notification = await notificationService.notifyUserOfPointsAwarded(
              registration.user,
              50,
              session.type || 'Gym Session',
              'gym'
            );
            
            // Emit socket notification to user in real-time
            const io = getSocketIO();
            if (io && notification) {
              io.to(registration.user.toString()).emit('notification', {
                _id: notification._id,
                type: 'points_awarded',
                message: notification.message,
                points: 50,
                category: 'gym',
                read: false,
                createdAt: notification.createdAt
              });
            }

            totalAwarded += 50;
            usersAwarded++;
          } catch (error) {
            console.error(`Error awarding points for gym registration ${registration._id}:`, error);
          }
        }
      }
    }
  }

  return { totalAwarded, usersAwarded, sessionsProcessed };
};

/**
 * Award points for started court reservations
 * Should be called periodically (e.g., every 15 minutes via cron job)
 * Awards points when reservation time has arrived (registration is closed)
 * @returns {Promise<Object>} Summary of points awarded
 */
export const awardPointsForStartedCourtReservations = async () => {
  const CourtReservation = (await import('../models/CourtReservation.js')).default;

  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  
  // Normalize today's date to midnight
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Find all confirmed reservations for today where start time has arrived and haven't received points
  const startedReservations = await CourtReservation.find({
    date: today,
    status: 'Confirmed',
    pointsAwarded: false,
    startTime: { $lte: currentTime }
  }).populate('court', 'name');

  let totalAwarded = 0;
  let usersAwarded = 0;

  for (const reservation of startedReservations) {
    try {
      // Award 100 points
      await awardPoints(reservation.user, 100, {
        category: 'court',
        description: `Court reservation confirmed: ${reservation.court?.name || 'Court'}`,
        relatedCourtReservation: reservation._id
      });

      // Mark points as awarded
      reservation.pointsAwarded = true;
      await reservation.save();

      // Create notification for the user
      const notification = await notificationService.notifyUserOfPointsAwarded(
        reservation.user,
        100,
        reservation.court?.name || 'Court',
        'court'
      );
      
      // Emit socket notification to user in real-time
      const io = getSocketIO();
      if (io && notification) {
        io.to(reservation.user.toString()).emit('notification', {
          _id: notification._id,
          type: 'points_awarded',
          message: notification.message,
          points: 100,
          category: 'court',
          read: false,
          createdAt: notification.createdAt
        });
      }

      totalAwarded += 100;
      usersAwarded++;
    } catch (error) {
      console.error(`Error awarding points for court reservation ${reservation._id}:`, error);
    }
  }

  return { totalAwarded, usersAwarded, reservationsProcessed: startedReservations.length };
};

/**
 * Award points for all started sessions (events + gym + courts)
 * Main function to be called by cron job
 * @returns {Promise<Object>} Combined summary
 */
export const awardPointsForAllStartedSessions = async () => {
  const eventResults = await awardPointsForPastCancellationEvents();
  const gymResults = await awardPointsForStartedGymSessions();
  const courtResults = await awardPointsForStartedCourtReservations();

  return {
    events: eventResults,
    gym: gymResults,
    courts: courtResults,
    totalPointsAwarded: eventResults.totalAwarded + gymResults.totalAwarded + courtResults.totalAwarded,
    totalUsersAwarded: eventResults.usersAwarded + gymResults.usersAwarded + courtResults.usersAwarded
  };
};

/**
 * Admin: Manually award points to a user
 * @param {string} userId - User ID
 * @param {number} points - Points to award
 * @param {Object} data - Category and description
 * @returns {Promise<Object>} Points awarded
 */
export const adminAwardPoints = async (userId, points, data) => {
  // Verify user exists
  const user = await User.findById(userId);
  if (!user) {
    throw new Error('User not found');
  }

  const result = await awardPoints(userId, points, {
    category: data.category,
    description: `Admin Award: ${data.description}`
  });

  return result;
};
