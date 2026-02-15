/**
 * Gym service layer
 * Handles all database operations related to gym sessions
 */

import GymSession from '../models/GymSession.js';
import GymRegistration from '../models/GymRegistration.js';
import User from '../models/User.js';
import { sendGymNotificationEmail } from './emailService.js';
import * as rewardPointsService from './rewardPointsService.js';
import * as notificationService from './notificationService.js';
import { scheduleGymSessionPoints, cancelScheduledGymSessionPoints, rescheduleGymSessionPoints } from '../jobs/pointsScheduler.js';
import mongoose from 'mongoose';

/**
 * Get gym sessions with flexible view options
 * Consolidates schedule and upcoming views into a single endpoint
 * @param {Object} options - Query options
 * @param {string} [options.view='upcoming'] - View type ('schedule' or 'upcoming')
 * @param {number} [options.month] - Month (1-12) - required for schedule view
 * @param {number} [options.year] - Year (e.g., 2025) - required for schedule view
 * @param {number} [options.limit=20] - Maximum number of sessions (for upcoming view)
 * @param {string} [options.sessionType] - Filter by session type
 * @returns {Promise<Object>} Object containing gym sessions based on view type
 */
export const getGymSessions = async ({ view = 'upcoming', month, year, limit = 20, sessionType } = {}) => {
  if (view === 'schedule') {
    // Schedule view - show sessions for a specific month
    if (!month || !year) {
      throw new Error('Month and year are required for schedule view');
    }

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const query = {
      date: { $gte: startDate, $lte: endDate }
    };

    if (sessionType) {
      query.type = sessionType;
    }

    const sessions = await GymSession.find(query)
      .sort({ date: 1, type: 1 })
      .select('-deletedAt -__v');

    const sessionTypeCounts = sessions.reduce((acc, session) => {
      const t = session.type || 'Unknown';
      acc[t] = (acc[t] || 0) + 1;
      return acc;
    }, {});

    return {
      view: 'schedule',
      month,
      year,
      totalSessions: sessions.length,
      sessionTypeCounts,
      sessions
    };
  } else {
    // Upcoming view - show future sessions
    const now = new Date();
    const query = { date: { $gte: now } };
    
    if (sessionType) {
      query.type = sessionType;
    }

    const sessions = await GymSession.find(query)
      .sort({ date: 1 })
      .limit(limit)
      .select('-deletedAt -__v');

    return {
      view: 'upcoming',
      totalSessions: sessions.length,
      limit,
      sessions
    };
  }
};

/**
 * Get gym schedule for a specific month
 * @param {Object} options - Query options
 * @param {number} options.month - Month (1-12)
 * @param {number} options.year - Year (e.g., 2025)
 * @param {string} [options.sessionType] - Filter by session type (yoga, pilates, aerobics, zumba, cross circuit, kick-boxing)
 * @param {string} [options.status] - Filter by status (default: 'Published')
 * @returns {Promise<Object>} Object containing gym sessions grouped by date
 */
export const getGymSchedule = async ({ month, year, sessionType } = {}) => {
  // Calculate start and end of the month
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59, 999);

  const query = {
    date: { $gte: startDate, $lte: endDate }
  };

  if (sessionType) {
    query.type = new RegExp(sessionType, 'i');
  }

  const sessions = await GymSession.find(query)
    .sort({ date: 1, type: 1 })
    .select('-deletedAt -__v');

  // Grouped schedule is no longer returned in the payload; keeping logic here is unnecessary

  const sessionTypeCounts = sessions.reduce((acc, session) => {
    const t = session.type || 'Unknown';
    acc[t] = (acc[t] || 0) + 1;
    return acc;
  }, {});

  return {
    month,
    year,
    totalSessions: sessions.length,
    sessionTypeCounts,
    sessions
  };
};

/**
 * Get all upcoming gym sessions
 * @param {Object} options - Query options
 * @param {number} [options.limit] - Maximum number of sessions to return
 * @param {string} [options.sessionType] - Filter by session type
 * @returns {Promise<Array>} Array of upcoming gym sessions
 */
export const getUpcomingGymSessions = async ({ limit = 20, sessionType } = {}) => {
  const now = new Date();

  const query = { date: { $gte: now } };
  if (sessionType) query.type = new RegExp(sessionType, 'i');

  const sessions = await GymSession.find(query)
    .sort({ date: 1 })
    .limit(limit)
    .select('-deletedAt -__v');

  return sessions;
};

/**
 * Get gym session by ID
 * @param {string} sessionId - The ID of the gym session
 * @returns {Promise<Object|null>} Gym session or null
 */
export const getGymSessionById = async (sessionId) => {
  const session = await GymSession.findById(sessionId).select('-deletedAt -__v');
  return session;
};

/**
 * Get available session types
 * @returns {Promise<Array>} Array of distinct session types
 */
export const getSessionTypes = async () => {
  const sessionTypes = await GymSession.distinct('type');
  return sessionTypes.filter(t => t);
};

/**
 * Create a new gym session
 * @param {Object} payload - Session data
 * @param {Date|string} payload.date - Date/time of the session
 * @param {number} payload.durationMinutes - Duration in minutes
 * @param {string} payload.type - Session type
 * @param {number} [payload.maxParticipants] - Max participants
 * @param {string} payload.createdBy - User ID creating the session
 * @returns {Promise<Object>} Created session document
 */
export const createGymSession = async ({ date, durationMinutes, type, maxParticipants = 0 }) => {
  const session = await GymSession.create({
    date,
    durationMinutes,
    type,
    maxParticipants
  });
  
  // Schedule points to be awarded when registration closes (1 hour before session)
  scheduleGymSessionPoints(session._id.toString(), session.date);
  
  return session;
};

/**
 * Delete/Cancel a gym session
 * @param {string} sessionId - The ID of the gym session to delete
 * @returns {Promise<Object|null>} Deleted gym session or null
 */
export const deleteGymSession = async (sessionId) => {
  // Get the session first to ensure it exists
  const session = await GymSession.findById(sessionId);
  if (!session) {
    return null;
  }

  // Find all active registrations for this session
  const registrations = await GymRegistration.find({
    gymSession: sessionId,
    status: 'Registered'
  }).populate('user', 'email firstName');

  // Send cancellation emails to all registered users
  const emailPromises = registrations.map(registration => {
    if (registration.user && registration.user.email) {
      return sendGymNotificationEmail({
        to: registration.user.email,
        firstName: registration.user.firstName || registration.registrationData.firstName,
        session: {
          type: session.type,
          date: session.date,
          durationMinutes: session.durationMinutes
        },
        templateType: 'SESSION_CANCELLED'
      });
    }
  });

  // Send all emails (don't wait for them to complete to avoid blocking)
  Promise.all(emailPromises).catch(err => {
    console.error('Error sending cancellation emails:', err);
  });

  // Cancel any scheduled points for this session
  cancelScheduledGymSessionPoints(sessionId);
  
  // Soft delete the session
  await session.softDelete();
  
  return session;
};

/**
 * Update a gym session
 * @param {string} sessionId - The ID of the gym session to update
 * @param {Object} updateData - Data to update
 * @param {Date|string} [updateData.date] - New date/time of the session
 * @param {number} [updateData.durationMinutes] - New duration in minutes
 * @param {string} [updateData.type] - New session type
 * @param {number} [updateData.maxParticipants] - New max participants
 * @returns {Promise<Object|null>} Updated gym session or null
 */
export const updateGymSession = async (sessionId, updateData) => {
  // Get the original session to compare changes
  const originalSession = await GymSession.findById(sessionId);
  if (!originalSession) {
    return null;
  }

  // Track what changed
  const changes = {};
  if (updateData.date && new Date(updateData.date).getTime() !== new Date(originalSession.date).getTime()) {
    changes.date = {
      old: originalSession.date,
      new: updateData.date
    };
  }
  if (updateData.durationMinutes && updateData.durationMinutes !== originalSession.durationMinutes) {
    changes.durationMinutes = {
      old: originalSession.durationMinutes,
      new: updateData.durationMinutes
    };
  }
  if (updateData.type && updateData.type !== originalSession.type) {
    changes.type = {
      old: originalSession.type,
      new: updateData.type
    };
  }

  // Update the session
  const session = await GymSession.findByIdAndUpdate(
    sessionId,
    updateData,
    { new: true, runValidators: true }
  );

  // If there are changes that affect users, send notification emails
  if (Object.keys(changes).length > 0) {
    // Find all active registrations for this session
    const registrations = await GymRegistration.find({
      gymSession: sessionId,
      status: 'Registered'
    }).populate('user', 'email firstName');

    // Send update emails to all registered users
    const emailPromises = registrations.map(registration => {
      if (registration.user && registration.user.email) {
        return sendGymNotificationEmail({
          to: registration.user.email,
          firstName: registration.user.firstName || registration.registrationData.firstName,
          session: {
            type: session.type,
            date: session.date,
            durationMinutes: session.durationMinutes
          },
          templateType: 'SESSION_UPDATED',
          changes
        });
      }
    });

    // Send all emails (don't wait for them to complete to avoid blocking)
    Promise.all(emailPromises).catch(err => {
      console.error('Error sending update emails:', err);
    });
  }
  
  // If date changed, reschedule points awarding
  if (changes.date) {
    rescheduleGymSessionPoints(sessionId, session.date);
  }

  return session;
};

/**
 * Register a user for a gym session
 * @param {string} sessionId - Gym session ID
 * @param {string} userId - User ID
 * @param {Object} registrationData - User registration data
 * @returns {Promise<Object>} Created registration
 */
export const registerForGymSession = async (sessionId, userId, registrationData) => {
  // 1. Find the gym session
  const session = await GymSession.findById(sessionId);
  if (!session || session.deletedAt) {
    throw new Error('Gym session not found');
  }

  // 2. Check if session is more than 1 hour in the future
  const now = new Date();
  const sessionTime = new Date(session.date);
  const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);
  
  if (sessionTime <= oneHourFromNow) {
    throw new Error('Registration is only allowed for sessions starting more than 1 hour from now');
  }

  // 3. Find the user
  const user = await User.findById(userId);
  if (!user) {
    throw new Error('User not found');
  }

  // 4. Check capacity (0 = unlimited)
  if (session.maxParticipants > 0) {
    const currentRegistrations = await GymRegistration.countDocuments({
      gymSession: sessionId,
      status: 'Registered'
    });

    if (currentRegistrations >= session.maxParticipants) {
      throw new Error('Gym session has reached maximum capacity');
    }
  }

  // 5. Check if user has any existing registration (active or cancelled)
  const existingRegistration = await GymRegistration.findOne({
    gymSession: sessionId,
    user: userId
  });

  if (existingRegistration) {
    if (existingRegistration.status === 'Registered') {
      throw new Error('You are already registered for this gym session');
    }
    
    // If cancelled, reactivate the registration
    if (existingRegistration.status === 'Cancelled') {
      existingRegistration.status = 'Registered';
      existingRegistration.registeredAt = new Date();
      // Update registration data with latest info
      existingRegistration.registrationData = {
        firstName: registrationData.firstName,
        lastName: registrationData.lastName,
        email: registrationData.email,
        universityId: registrationData.universityId,
        role: registrationData.role
      };
      await existingRegistration.save();
      
      // Return populated registration
      return await GymRegistration.findById(existingRegistration._id)
        .populate('gymSession', 'date durationMinutes type maxParticipants')
        .populate('user', 'email role');
    }
  }

  // 6. Create registration
  const registration = new GymRegistration({
    gymSession: sessionId,
    user: userId,
    registrationData: {
      firstName: registrationData.firstName,
      lastName: registrationData.lastName,
      email: registrationData.email,
      universityId: registrationData.universityId,
      role: registrationData.role
    },
    status: 'Registered'
  });

  await registration.save();

  // Note: Points will be awarded when the session starts, not at registration time

  // Return populated registration
  return await GymRegistration.findById(registration._id)
    .populate('gymSession', 'date durationMinutes type maxParticipants')
    .populate('user', 'email role');
};

/**
 * Cancel a gym registration
 * @param {string} sessionId - Gym session ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Updated registration
 */
export const cancelGymRegistration = async (sessionId, userId) => {
  const registration = await GymRegistration.findOne({
    gymSession: sessionId,
    user: userId,
    status: 'Registered'
  });

  if (!registration) {
    throw new Error('No active registration found for this gym session');
  }

  // Check if session is more than 1 hour in the future
  const session = await GymSession.findById(sessionId);
  if (session) {
    const now = new Date();
    const sessionTime = new Date(session.date);
    const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);
    
    if (sessionTime <= oneHourFromNow) {
      throw new Error('Cannot cancel registration for sessions starting within 1 hour');
    }
  }

  await registration.cancel();

  // Deduct points if they were already awarded (after registration closed - 1 hour before session)
  if (registration.pointsAwarded) {
    try {
      const sessionName = session ? session.type || 'Gym Session' : 'Gym Session';
      await rewardPointsService.deductPoints(userId, 50, {
        category: 'gym_cancellation',
        description: `Cancelled gym session: ${sessionName}`,
        relatedGymSession: sessionId
      });
      
      // Send notification about points deduction
      await notificationService.notifyUserOfPointsDeducted(userId, 50, sessionName, 'gym');
    } catch (pointsError) {
      console.error('Failed to deduct points for gym cancellation:', pointsError);
      // Don't fail the cancellation if points deduction fails
    }
  }

  return await GymRegistration.findById(registration._id)
    .populate('gymSession', 'date durationMinutes type maxParticipants')
    .populate('user', 'email role');
};

/**
 * Get user's gym registrations with pagination
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Registrations with pagination
 */
export const getUserGymRegistrations = async (userId, options = {}) => {
  const {
    page = 1,
    limit = 10,
    status
  } = options;

  const skip = (page - 1) * limit;

  const filter = { user: userId };

  if (status) {
    filter.status = status;
  }

  const registrations = await GymRegistration.find(filter)
    .populate('gymSession', 'date durationMinutes type maxParticipants')
    .sort({ registeredAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const totalCount = await GymRegistration.countDocuments(filter);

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
 * Check if user is registered for a gym session
 * @param {string} sessionId - Gym session ID
 * @param {string} userId - User ID
 * @returns {Promise<Object|null>} Registration or null
 */
export const checkUserGymRegistration = async (sessionId, userId) => {
  const registration = await GymRegistration.findOne({
    gymSession: sessionId,
    user: userId,
    status: 'Registered'
  })
    .populate('gymSession', 'date durationMinutes type maxParticipants')
    .lean();

  return registration;
};

/**
 * Get all registrations for a gym session (EventOffice/Admin only)
 * @param {string} sessionId - Gym session ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Registrations with pagination and stats
 */
export const getGymSessionRegistrations = async (sessionId, options = {}) => {
  const {
    page = 1,
    limit = 10,
    status
  } = options;

  const skip = (page - 1) * limit;

  const filter = { gymSession: sessionId };

  if (status) {
    filter.status = status;
  }

  const registrations = await GymRegistration.find(filter)
    .populate('user', 'email role firstName lastName universityId')
    .sort({ registeredAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const totalCount = await GymRegistration.countDocuments(filter);

  const sessionObjectId = typeof sessionId === 'string'
    ? new mongoose.Types.ObjectId(sessionId)
    : sessionId;

  const stats = await GymRegistration.aggregate([
    { $match: { gymSession: sessionObjectId } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  const statsMap = stats.reduce((acc, stat) => {
    acc[stat._id] = stat.count;
    return acc;
  }, {});

  return {
    registrations,
    pagination: {
      total: totalCount,
      page,
      limit,
      pages: Math.ceil(totalCount / limit),
      hasNextPage: page < Math.ceil(totalCount / limit),
      hasPrevPage: page > 1
    },
    stats: {
      total: stats.reduce((sum, stat) => sum + stat.count, 0),
      registered: statsMap.Registered || 0,
      cancelled: statsMap.Cancelled || 0
    }
  };
};

