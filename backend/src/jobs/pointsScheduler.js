/**
 * Scheduled job manager for instant reward points awarding
 * Schedules jobs to award points exactly when registration closes
 */

import * as rewardPointsService from '../services/rewardPointsService.js';

// Store scheduled timeouts (in production, use a proper job queue like Bull or Agenda)
const scheduledJobs = new Map();

/**
 * Schedule a job to award points when gym session registration closes
 * @param {string} sessionId - Gym session ID
 * @param {Date} sessionDate - Session start date/time
 */
export const scheduleGymSessionPoints = (sessionId, sessionDate) => {
  const now = new Date();
  const sessionTime = new Date(sessionDate);
  const registrationCloseTime = new Date(sessionTime.getTime() - 60 * 60 * 1000); // 1 hour before
  
  // Calculate delay in milliseconds
  const delay = registrationCloseTime.getTime() - now.getTime();
  
  // Only schedule if registration close time is in the future
  if (delay > 0) {
    // Cancel any existing job for this session
    if (scheduledJobs.has(sessionId)) {
      clearTimeout(scheduledJobs.get(sessionId));
    }
    
    // Schedule the job
    const timeoutId = setTimeout(async () => {
      console.log(`[Points Scheduler] Awarding points for gym session ${sessionId} (registration closed)`);
      try {
        await awardPointsForGymSession(sessionId);
        scheduledJobs.delete(sessionId);
      } catch (error) {
        console.error(`[Points Scheduler] Error awarding points for gym session ${sessionId}:`, error);
      }
    }, delay);
    
    scheduledJobs.set(sessionId, timeoutId);
    
    console.log(`[Points Scheduler] Scheduled points for gym session ${sessionId} at ${registrationCloseTime.toISOString()} (in ${Math.round(delay / 1000 / 60)} minutes)`);
  } else if (delay > -2 * 60 * 60 * 1000) {
    // If registration closed recently (within last 2 hours), award immediately
    console.log(`[Points Scheduler] Registration already closed for gym session ${sessionId}, awarding points immediately`);
    awardPointsForGymSession(sessionId).catch(error => {
      console.error(`[Points Scheduler] Error awarding points for gym session ${sessionId}:`, error);
    });
  }
};

/**
 * Award points for a specific gym session
 * @param {string} sessionId - Gym session ID
 */
const awardPointsForGymSession = async (sessionId) => {
  const GymRegistration = (await import('../models/GymRegistration.js')).default;
  const GymSession = (await import('../models/GymSession.js')).default;
  
  const session = await GymSession.findById(sessionId);
  if (!session) {
    console.log(`[Points Scheduler] Gym session ${sessionId} not found`);
    return;
  }
  
  // Find all active registrations that haven't received points
  const registrations = await GymRegistration.find({
    gymSession: sessionId,
    status: 'Registered',
    pointsAwarded: false
  });
  
  let awarded = 0;
  for (const registration of registrations) {
    try {
      // Award 50 points
      await rewardPointsService.awardPoints(registration.user, 50, {
        category: 'gym',
        description: `Gym session registration confirmed: ${session.type || 'Session'}`,
        relatedGymSession: session._id
      });
      
      // Mark points as awarded
      registration.pointsAwarded = true;
      await registration.save();
      
      awarded++;
    } catch (error) {
      console.error(`[Points Scheduler] Error awarding points for registration ${registration._id}:`, error);
    }
  }
  
  console.log(`[Points Scheduler] Awarded 50 points to ${awarded} users for gym session ${sessionId}`);
};

/**
 * Cancel a scheduled job for a gym session
 * @param {string} sessionId - Gym session ID
 */
export const cancelScheduledGymSessionPoints = (sessionId) => {
  if (scheduledJobs.has(sessionId)) {
    clearTimeout(scheduledJobs.get(sessionId));
    scheduledJobs.delete(sessionId);
    console.log(`[Points Scheduler] Cancelled scheduled points for gym session ${sessionId}`);
  }
};

/**
 * Reschedule points for a gym session (when session time is updated)
 * @param {string} sessionId - Gym session ID
 * @param {Date} newSessionDate - New session start date/time
 */
export const rescheduleGymSessionPoints = (sessionId, newSessionDate) => {
  cancelScheduledGymSessionPoints(sessionId);
  scheduleGymSessionPoints(sessionId, newSessionDate);
};

/**
 * Initialize scheduler by loading all upcoming gym sessions
 * Call this when the server starts
 */
export const initializeGymSessionScheduler = async () => {
  const GymSession = (await import('../models/GymSession.js')).default;
  
  const now = new Date();
  const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);
  
  // Find all future sessions where registration hasn't closed yet
  const upcomingSessions = await GymSession.find({
    date: { $gte: oneHourFromNow }
  }).select('_id date type');
  
  console.log(`[Points Scheduler] Initializing scheduler with ${upcomingSessions.length} upcoming gym sessions`);
  
  for (const session of upcomingSessions) {
    scheduleGymSessionPoints(session._id.toString(), session.date);
  }
};

/**
 * Clean up all scheduled jobs (call on server shutdown)
 */
export const shutdownScheduler = () => {
  console.log(`[Points Scheduler] Shutting down, cancelling ${scheduledJobs.size} scheduled jobs`);
  for (const timeoutId of scheduledJobs.values()) {
    clearTimeout(timeoutId);
  }
  scheduledJobs.clear();
};

export default {
  scheduleGymSessionPoints,
  cancelScheduledGymSessionPoints,
  rescheduleGymSessionPoints,
  initializeGymSessionScheduler,
  shutdownScheduler
};
