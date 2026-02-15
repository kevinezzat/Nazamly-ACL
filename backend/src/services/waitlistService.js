import EventWaitlist from '../models/EventWaitlist.js';
import Event from '../models/Event.js';
import User from '../models/User.js';
import EventRegistration from '../models/EventRegistration.js';
import { sendWaitlistVacancyEmail } from './emailService.js';
import mongoose from 'mongoose';

// Maximum waitlist size (2x event capacity or 100, whichever is smaller)
const MAX_WAITLIST_SIZE = 100;

/**
 * Add a user to event waitlist
 * @param {string} eventId - Event ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Created waitlist entry
 */
export const addToWaitlist = async (eventId, userId) => {
  // 1. Find the event
  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error('Event not found');
  }

  // 2. Check if event has capacity
  if (!event.capacity) {
    throw new Error('This event does not have a capacity limit and does not support waitlist');
  }

  // 3. Check if event is actually full
  const currentRegistrations = await EventRegistration.countDocuments({
    event: eventId,
    status: 'Registered'
  });

  if (currentRegistrations < event.capacity) {
    throw new Error('Event still has available spots. Please register directly.');
  }

  // 4. Check if user is already registered
  const existingRegistration = await EventRegistration.findOne({
    event: eventId,
    user: userId,
    status: { $ne: 'Cancelled' }
  });

  if (existingRegistration) {
    throw new Error('You are already registered for this event');
  }

  // 5. Check if user is already on waitlist
  const existingWaitlist = await EventWaitlist.findOne({
    event: eventId,
    user: userId
  });

  if (existingWaitlist) {
    throw new Error('You are already on the waitlist for this event');
  }

  // 6. Check waitlist size limit
  const currentWaitlistSize = await EventWaitlist.countDocuments({ event: eventId });
  const maxWaitlist = Math.min(event.capacity * 2, MAX_WAITLIST_SIZE);

  if (currentWaitlistSize >= maxWaitlist) {
    throw new Error(`Waitlist is full (maximum ${maxWaitlist} people)`);
  }

  // 7. Check if event registration deadline has passed
  if (event.registrationDeadline && new Date() > new Date(event.registrationDeadline)) {
    throw new Error('Registration deadline has passed');
  }

  // 8. Check if event has already started
  if (event.startDate && new Date() > new Date(event.startDate)) {
    throw new Error('Event has already started');
  }

  // 9. Check if event is published
  if (event.status !== 'Published') {
    throw new Error('Event is not published');
  }

  // 10. Check if user has access to this event (role-based restriction)
  const user = await User.findById(userId);
  if (!user) {
    throw new Error('User not found');
  }

  if (!event.canUserAccess(user.role)) {
    throw new Error('You do not have access to join the waitlist for this event');
  }

  // 11. Create waitlist entry
  const waitlistEntry = new EventWaitlist({
    event: eventId,
    user: userId
  });

  await waitlistEntry.save();

  // Return populated entry
  return await EventWaitlist.findById(waitlistEntry._id)
    .populate('event', 'name type location startDate endDate capacity')
    .populate('user', 'email role firstName lastName');
};

/**
 * Remove a user from event waitlist
 * @param {string} eventId - Event ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Deleted waitlist entry
 */
export const removeFromWaitlist = async (eventId, userId) => {
  const waitlistEntry = await EventWaitlist.findOne({
    event: eventId,
    user: userId
  });

  if (!waitlistEntry) {
    throw new Error('You are not on the waitlist for this event');
  }

  await EventWaitlist.deleteOne({ _id: waitlistEntry._id });

  return waitlistEntry;
};

/**
 * Get user's waitlisted events with pagination
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Waitlisted events with pagination
 */
export const getUserWaitlist = async (userId, options = {}) => {
  const {
    page = 1,
    limit = 10
  } = options;

  const skip = (page - 1) * limit;

  const waitlistEntries = await EventWaitlist.find({ user: userId })
    .populate({
      path: 'event',
      select: 'name type description location startDate endDate capacity registrationDeadline status heroImage'
    })
    .sort({ addedAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const totalCount = await EventWaitlist.countDocuments({ user: userId });

  // Get current registration count for each event
  const waitlistWithCapacity = await Promise.all(
    waitlistEntries.map(async (entry) => {
      if (!entry.event) return null; // Event was deleted

      const registeredCount = await EventRegistration.countDocuments({
        event: entry.event._id,
        status: 'Registered'
      });

      const waitlistPosition = await EventWaitlist.countDocuments({
        event: entry.event._id,
        addedAt: { $lt: entry.addedAt }
      });

      return {
        ...entry,
        registeredCount,
        waitlistPosition: waitlistPosition + 1, // 1-indexed position
        spotsAvailable: entry.event.capacity - registeredCount
      };
    })
  );

  // Filter out deleted events
  const validEntries = waitlistWithCapacity.filter(entry => entry !== null);

  return {
    waitlistEntries: validEntries,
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
 * Get all users on waitlist for an event
 * @param {string} eventId - Event ID
 * @returns {Promise<Array>} Array of waitlist entries
 */
export const getEventWaitlist = async (eventId) => {
  return await EventWaitlist.find({ event: eventId })
    .populate('user', 'email role firstName lastName universityId')
    .sort({ addedAt: 1 }) // FIFO order
    .lean();
};

/**
 * Check if a user is on waitlist for an event
 * @param {string} eventId - Event ID
 * @param {string} userId - User ID
 * @returns {Promise<Object|null>} Waitlist entry or null
 */
export const checkWaitlistStatus = async (eventId, userId) => {
  const waitlistEntry = await EventWaitlist.findOne({
    event: eventId,
    user: userId
  }).lean();

  if (!waitlistEntry) {
    return null;
  }

  // Get waitlist position (1-indexed)
  const position = await EventWaitlist.countDocuments({
    event: eventId,
    addedAt: { $lt: waitlistEntry.addedAt }
  });

  // Get total waitlist size
  const totalWaitlisted = await EventWaitlist.countDocuments({ event: eventId });

  return {
    ...waitlistEntry,
    position: position + 1,
    totalWaitlisted
  };
};

/**
 * Notify all waitlisted users and clear the waitlist for an event
 * Called when a spot becomes available (e.g., someone cancels)
 * @param {string} eventId - Event ID
 * @returns {Promise<number>} Number of users notified
 */
export const notifyAndClearWaitlist = async (eventId) => {
  // 1. Get the event
  const event = await Event.findById(eventId);
  if (!event) {
    console.log('Event not found, skipping waitlist notification');
    return 0;
  }

  // 2. Get all waitlisted users
  const waitlistEntries = await EventWaitlist.find({ event: eventId })
    .populate('user', 'email firstName lastName')
    .lean();

  if (waitlistEntries.length === 0) {
    console.log('No users on waitlist, skipping notification');
    return 0;
  }

  console.log(`📧 Notifying ${waitlistEntries.length} waitlisted users for event: ${event.name}`);

  // 3. Send emails to all waitlisted users
  const emailPromises = waitlistEntries.map(async (entry) => {
    if (entry.user && entry.user.email) {
      try {
        await sendWaitlistVacancyEmail({
          to: entry.user.email,
          firstName: entry.user.firstName || 'there',
          event: {
            id: event._id.toString(),
            name: event.name,
            type: event.type,
            location: event.location,
            startDate: event.startDate,
            endDate: event.endDate,
            registrationDeadline: event.registrationDeadline
          }
        });
        console.log(`✅ Sent waitlist vacancy email to ${entry.user.email}`);
      } catch (error) {
        console.error(`❌ Failed to send email to ${entry.user.email}:`, error);
        // Don't fail the whole process if one email fails
      }
    }
  });

  await Promise.all(emailPromises);

  // 4. Clear all waitlist entries for this event
  const deleteResult = await EventWaitlist.deleteMany({ event: eventId });
  console.log(`🗑️ Cleared ${deleteResult.deletedCount} waitlist entries for event: ${event.name}`);

  return waitlistEntries.length;
};

/**
 * Get waitlist count for an event
 * @param {string} eventId - Event ID
 * @returns {Promise<number>} Number of users on waitlist
 */
export const getWaitlistCount = async (eventId) => {
  return await EventWaitlist.countDocuments({ event: eventId });
};
