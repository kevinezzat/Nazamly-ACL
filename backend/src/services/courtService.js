/**
 * Court service layer
 * Handles all database operations related to court management
 * Uses separate CourtReservation collection for scalability
 */

import Court from '../models/Court.js';
import CourtReservation from '../models/CourtReservation.js';
import { UNIVERSITY_SLOTS, getEndTimeForStart, isValidStartTime } from '../constants/universitySchedule.js';
import * as rewardPointsService from './rewardPointsService.js';

/**
 * Get all courts with optional filtering
 * @param {Object} options - Query options
 * @param {string} [options.type] - Filter by court type (Basketball, Tennis, Football)
 * @param {string} [options.status] - Filter by status (Active, Maintenance, Closed)
 * @param {number} [options.page] - Page number for pagination
 * @param {number} [options.limit] - Number of items per page
 * @returns {Promise<Object>} Object containing courts and pagination metadata
 */
export const getAllCourts = async ({ type, status, page = 1, limit = 10 } = {}) => {
  // Build query
  const query = {};

  // Filter by court type
  if (type) {
    query.type = type;
  }

  // Filter by status
  if (status) {
    query.status = status;
  }

  // Calculate skip for pagination
  const skip = (page - 1) * limit;

  // Execute query with pagination
  const [courts, totalCount] = await Promise.all([
    Court.find(query)
      .sort({ type: 1, name: 1 }) // Sort by type, then name
      .skip(skip)
      .limit(limit),
    Court.countDocuments(query)
  ]);

  // Calculate pagination metadata
  const totalPages = Math.ceil(totalCount / limit);
  const hasNextPage = page < totalPages;
  const hasPrevPage = page > 1;

  return {
    courts,
    pagination: {
      page,
      limit,
      totalCount,
      totalPages,
      hasNextPage,
      hasPrevPage
    }
  };
};

/**
 * Get a single court by ID
 * @param {string} courtId - The ID of the court
 * @returns {Promise<Object|null>} Court document or null
 */
export const getCourtById = async (courtId) => {
  return await Court.findById(courtId);
};

/**
 * Get available time slots for a specific court on a specific date
 * @param {string} courtId - The ID of the court
 * @param {string} date - Date in YYYY-MM-DD format
 * @returns {Promise<Array|null>} Array of slot objects or null if court not found
 */
export const getAvailableSlots = async (courtId, date) => {
  // Verify court exists
  const court = await Court.findById(courtId);
  
  if (!court) {
    return null;
  }

  // Normalize date to midnight
  const queryDate = new Date(date);
  queryDate.setUTCHours(0, 0, 0, 0);

  // Get all confirmed reservations for this court on this date
  const reservations = await CourtReservation.find({
    court: courtId,
    date: queryDate,
    status: 'Confirmed'
  }).select('startTime endTime');

  // Create a Set of booked start times for quick lookup
  const bookedStartTimes = new Set(reservations.map(r => r.startTime));

  // Map university slots to availability status
  const slots = UNIVERSITY_SLOTS.map(slot => ({
    startTime: slot.startTime,
    endTime: slot.endTime,
    duration: slot.duration,
    isAvailable: !bookedStartTimes.has(slot.startTime),
    status: bookedStartTimes.has(slot.startTime) ? 'Booked' : 'Available'
  }));

  return slots;
};

/**
 * Create a new court reservation
 * @param {string} courtId - The ID of the court
 * @param {string} userId - The ID of the user making the reservation
 * @param {string} date - Date in YYYY-MM-DD format
 * @param {string} startTime - Start time in HH:MM format
 * @returns {Promise<Object>} Created reservation object
 * @throws {Error} If validation fails or conflict exists
 */
export const createReservation = async (courtId, userId, date, startTime) => {
  // Validate start time is a valid university slot
  if (!isValidStartTime(startTime)) {
    throw new Error(`Invalid start time. Must be one of: ${UNIVERSITY_SLOTS.map(s => s.startTime).join(', ')}`);
  }

  // Get corresponding end time
  const endTime = getEndTimeForStart(startTime);

  // Normalize date to midnight
  const reservationDate = new Date(date);
  reservationDate.setUTCHours(0, 0, 0, 0);

  // Check for overlapping reservations
  const overlapping = await CourtReservation.findOverlapping(courtId, reservationDate, startTime, endTime);

  if (overlapping.length > 0) {
    throw new Error('This time slot is already booked');
  }

  // Verify court exists and is active
  const court = await Court.findById(courtId);
  if (!court) {
    throw new Error('Court not found');
  }

  if (court.status !== 'Active') {
    throw new Error(`Court is currently ${court.status.toLowerCase()} and cannot be booked`);
  }

  // Create the reservation
  const reservation = new CourtReservation({
    court: courtId,
    user: userId,
    date: reservationDate,
    startTime,
    endTime,
    status: 'Confirmed'
  });

  await reservation.save();

  // Populate court and user details for response
  await reservation.populate('court', 'name type location');
  await reservation.populate('user', 'name email');

  // Note: Points will be awarded when the reservation time starts, not at booking time

  return reservation;
};

/**
 * Create a new court
 * @param {Object} courtData - Court data
 * @returns {Promise<Object>} Created court document
 */
export const createCourt = async (courtData) => {
  const court = new Court(courtData);
  return await court.save();
};

/**
 * Update a court
 * @param {string} courtId - The ID of the court
 * @param {Object} updates - Fields to update
 * @returns {Promise<Object>} Updated court document
 */
export const updateCourt = async (courtId, updates) => {
  return await Court.findByIdAndUpdate(courtId, updates, { new: true, runValidators: true });
};

/**
 * Delete a court (soft delete)
 * @param {string} courtId - The ID of the court
 * @returns {Promise<Object>} Deleted court document
 */
export const deleteCourt = async (courtId) => {
  const court = await Court.findById(courtId);
  if (!court) {
    return null;
  }
  await court.softDelete();
  return court;
};
