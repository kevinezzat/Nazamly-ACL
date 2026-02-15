import MatchRequest from '../models/MatchRequest.js';
import Court from '../models/Court.js';
import User from '../models/User.js';
import CourtReservation from '../models/CourtReservation.js';

/**
 * Create a new match request
 * @param {string} userId - User ID
 * @param {Object} requestData - Match request data
 * @returns {Promise<Object>} Created match request
 */
export const createMatchRequest = async (userId, requestData) => {
  const { courtId, sport, date, timeSlot, skillLevel, contactInfo, capacity } = requestData;
  
  // 1. Validate court exists
  const court = await Court.findById(courtId);
  if (!court) {
    throw new Error('Court not found');
  }
  
  // 2. Validate court type matches sport
  if (court.type !== sport) {
    throw new Error(`Selected court is for ${court.type}, not ${sport}`);
  }
  
  // 3. Validate date is in the future
  const requestDate = new Date(date);
  if (requestDate < new Date()) {
    throw new Error('Cannot create match request for past dates');
  }
  
  // 4. Check if user already has an active request for the same court/date/time
  const existingRequest = await MatchRequest.findOne({
    user: userId,
    court: courtId,
    date: requestDate,
    timeSlot,
    status: 'Active',
    deletedAt: null
  });
  
  if (existingRequest) {
    throw new Error('You already have an active match request for this court, date, and time');
  }

  // 4.5 Check if court is already reserved and auto-reserve
  const [startPart, endPart] = timeSlot.split('-');
  const startTime = startPart.trim();
  const endTime = endPart.trim();

  // Check for existing reservation
  const existingReservation = await CourtReservation.findOne({
    court: courtId,
    date: requestDate,
    startTime: startTime,
    status: 'Confirmed'
  });

  if (existingReservation) {
    // If reserved by someone else, block
    // If reserved by me, maybe allow? For now, block to be safe as per "cant request... that is already reserved"
    throw new Error('Court is already reserved for this time slot');
  }

  // Attempt to create reservation
  // Note: This might fail if the time slot is not one of the valid university slots (e.g. evening slots)
  // or if a race condition occurs.
  try {
    const reservation = new CourtReservation({
      court: courtId,
      user: userId,
      date: requestDate,
      startTime: startTime,
      endTime: endTime,
      status: 'Confirmed'
    });
    await reservation.save();
  } catch (error) {
    // Handle validation errors (e.g. invalid time slot) or duplicate key errors
    if (error.name === 'ValidationError') {
       throw new Error(`Cannot reserve court: ${error.message}`);
    }
    if (error.code === 11000) {
       throw new Error('Court is already reserved for this time slot');
    }
    throw error;
  }
  
  // 5. Calculate expiration time (1 hour after the time slot ends)
  const timeSlotEnd = timeSlot.split('-')[1].trim(); // Extract end time "11:30"
  const [hours, minutes] = timeSlotEnd.split(':');
  const expiresAt = new Date(requestDate);
  expiresAt.setHours(parseInt(hours) + 1, parseInt(minutes), 0, 0);
  
  // 6. Create match request
  const matchRequest = new MatchRequest({
    user: userId,
    court: courtId,
    sport,
    date: requestDate,
    timeSlot,
    skillLevel,
    contactInfo,
    expiresAt,
    capacity: capacity || 2,
    currentPlayers: 1,
    joinedPlayers: [userId],
    status: 'Active'
  });
  
  try {
    await matchRequest.save();
  } catch (error) {
    // If match request fails, we should ideally rollback the reservation
    // But for now, we'll leave the reservation as is (user still has the court)
    // or we could try to delete it.
    await CourtReservation.deleteOne({ 
        court: courtId, 
        user: userId, 
        date: requestDate, 
        startTime: startTime 
    });
    throw error;
  }
  
  // 7. Populate and return
  return await MatchRequest.findById(matchRequest._id)
    .populate('user', 'firstName lastName email role profilePicture')
    .populate('court', 'name type location')
    .lean();
};

/**
 * Get all active match requests with filters
 * @param {Object} filters - Query filters
 * @returns {Promise<Object>} Match requests with pagination
 */
export const getMatchRequests = async (filters = {}) => {
  const {
    sport,
    date,
    timeSlot,
    skillLevel,
    courtId,
    page = 1,
    limit = 20
  } = filters;
  
  const skip = (page - 1) * limit;
  
  // Build query
  const query = {
    status: 'Active',
    expiresAt: { $gt: new Date() }, // Only non-expired
    deletedAt: null
  };
  
  if (sport) query.sport = sport;
  if (courtId) query.court = courtId;
  if (skillLevel) query.skillLevel = skillLevel;
  if (timeSlot) query.timeSlot = timeSlot;
  
  if (date) {
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(date);
    endDate.setHours(23, 59, 59, 999);
    query.date = { $gte: startDate, $lte: endDate };
  }
  
  // Execute query
  const [requests, total] = await Promise.all([
    MatchRequest.find(query)
      .populate('user', 'firstName lastName email role profilePicture')
      .populate('court', 'name type location')
      .sort({ date: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    MatchRequest.countDocuments(query)
  ]);
  
  return {
    requests,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      hasPrevPage: page > 1
    }
  };
};

/**
 * Get user's own match requests
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} User's match requests with pagination
 */
export const getUserMatchRequests = async (userId, options = {}) => {
  const {
    status,
    page = 1,
    limit = 20
  } = options;
  
  const skip = (page - 1) * limit;
  
  // Build query
  const query = {
    user: userId,
    deletedAt: null
  };
  
  if (status) {
    query.status = status;
  }
  
  // Execute query
  const [requests, total] = await Promise.all([
    MatchRequest.find(query)
      .populate('court', 'name type location')
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    MatchRequest.countDocuments(query)
  ]);
  
  return {
    requests,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      hasPrevPage: page > 1
    }
  };
};

/**
 * Cancel a match request
 * @param {string} requestId - Match request ID
 * @param {string} userId - User ID (for ownership verification)
 * @returns {Promise<Object>} Cancelled match request
 */
export const cancelMatchRequest = async (requestId, userId) => {
  const matchRequest = await MatchRequest.findById(requestId);
  
  if (!matchRequest) {
    throw new Error('Match request not found');
  }
  
  // Verify ownership
  if (matchRequest.user.toString() !== userId.toString()) {
    throw new Error('You can only cancel your own match requests');
  }
  
  // Check if already cancelled or expired
  if (matchRequest.status !== 'Active') {
    throw new Error('Match request is already cancelled or expired');
  }
  
  await matchRequest.cancel();

  // Cancel associated court reservation
  const [startPart] = matchRequest.timeSlot.split('-');
  const startTime = startPart.trim();
  
  const reservation = await CourtReservation.findOne({
    court: matchRequest.court,
    user: matchRequest.user,
    date: matchRequest.date,
    startTime: startTime,
    status: 'Confirmed'
  });

  if (reservation) {
    await reservation.cancel();
  }
  
  return await MatchRequest.findById(requestId)
    .populate('court', 'name type location')
    .lean();
};

/**
 * Delete (soft delete) a match request
 * @param {string} requestId - Match request ID
 * @param {string} userId - User ID (for ownership verification)
 * @returns {Promise<Object>} Deleted match request
 */
export const deleteMatchRequest = async (requestId, userId) => {
  const matchRequest = await MatchRequest.findById(requestId);
  
  if (!matchRequest) {
    throw new Error('Match request not found');
  }
  
  // Verify ownership
  if (matchRequest.user.toString() !== userId.toString()) {
    throw new Error('You can only delete your own match requests');
  }
  
  await matchRequest.softDelete();

  // Cancel associated court reservation
  const [startPart] = matchRequest.timeSlot.split('-');
  const startTime = startPart.trim();
  
  const reservation = await CourtReservation.findOne({
    court: matchRequest.court,
    user: matchRequest.user,
    date: matchRequest.date,
    startTime: startTime,
    status: 'Confirmed'
  });

  if (reservation) {
    await reservation.cancel();
  }
  
  return { message: 'Match request deleted successfully' };
};

/**
 * Auto-expire old match requests (to be run periodically via cron)
 * @returns {Promise<Object>} Expiration result
 */
export const autoExpireMatchRequests = async () => {
  const result = await MatchRequest.updateMany(
    {
      status: 'Active',
      expiresAt: { $lt: new Date() },
      deletedAt: null
    },
    {
      $set: { status: 'Expired' }
    }
  );
  
  return {
    message: 'Auto-expired old match requests',
    modifiedCount: result.modifiedCount
  };
};

/**
 * Join a match request
 * @param {string} requestId - Match request ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Updated match request
 */
export const joinMatchRequest = async (requestId, userId) => {
  const matchRequest = await MatchRequest.findById(requestId);
  
  if (!matchRequest) {
    throw new Error('Match request not found');
  }
  
  if (matchRequest.deletedAt) {
    throw new Error('This match request is no longer active');
  }

  // Check if user is the creator
  if (matchRequest.user.toString() === userId.toString()) {
    throw new Error('You cannot join your own request');
  }
  
  // Check if user already joined
  if (matchRequest.joinedPlayers.includes(userId)) {
    throw new Error('You have already joined this request');
  }
  
  // Check capacity
  if (matchRequest.currentPlayers >= matchRequest.capacity) {
    throw new Error('Match request is full');
  }
  
  // Add user to joined players
  matchRequest.joinedPlayers.push(userId);
  matchRequest.currentPlayers += 1;
  
  // If capacity reached, mark as fulfilled/deleted
  if (matchRequest.currentPlayers >= matchRequest.capacity) {
    matchRequest.deletedAt = new Date();
    matchRequest.status = 'Fulfilled';
  }
  
  await matchRequest.save();
  
  return await MatchRequest.findById(requestId)
    .setOptions({ includeDeleted: true })
    .populate('user', 'firstName lastName email role profilePicture')
    .populate('court', 'name type location')
    .lean();
};
