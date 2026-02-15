/**
 * Gym controller
 * Handles gym session-related HTTP requests
 */

import * as gymService from '../services/gymService.js';
import { 
  getGymScheduleSchema, 
  getUpcomingSessionsSchema, 
  createGymSessionSchema, 
  updateGymSessionSchema, 
  getGymSessionsSchema,
  gymRegistrationSchema,
  sessionIdParamSchema,
  getRegistrationsQuerySchema
} from '../validators/gymValidator.js';

/**
 * Get gym sessions with flexible view options
 * GET /api/gym/sessions
 * Query params: view (schedule|upcoming), month, year, limit, sessionType
 * Authenticated - requires Student, Staff, TA, Professor, or EventOffice role
 */
export const getGymSessions = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = getGymSessionsSchema.validate(req.query, { abortEarly: false });
   
    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        message: errors[0],
        errors: errors
      });
    }

    // Call service to get gym sessions
    const result = await gymService.getGymSessions(value);
    
    return res.status(200).json(result);

  } catch (err) {
    console.error('Get gym sessions error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Get gym schedule for a specific month
 * GET /api/gym/schedule
 * Query params: month (1-12), year (e.g., 2025), sessionType (optional)
 * Public access - no authentication required
 */
export const getGymSchedule = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = getGymScheduleSchema.validate(req.query, { abortEarly: false });
   
    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        message: errors[0],
        errors: errors
      });
    }

  // Call service to get gym schedule (returns grouped schedule + flat list)
  const result = await gymService.getGymSchedule(value);
  
  return res.status(200).json(result);

  } catch (err) {
    console.error('Get gym schedule error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Get upcoming gym sessions
 * GET /api/gym/upcoming
 * Query params: limit (optional), sessionType (optional)
 * Public access - no authentication required
 */
export const getUpcomingSessions = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = getUpcomingSessionsSchema.validate(req.query, { abortEarly: false });

    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        message: errors[0],
        errors: errors
      });
    }

    // Call service to get upcoming sessions
    const sessions = await gymService.getUpcomingGymSessions(value);

    return res.status(200).json({ 
      count: sessions.length,
      sessions: sessions.map(s => ({
        id: s._id,
        date: s.date,
        durationMinutes: s.durationMinutes,
        type: s.type,
        maxParticipants: s.maxParticipants,
        createdAt: s.createdAt
      }))
    });

  } catch (err) {
    console.error('Get upcoming sessions error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Get a specific gym session by ID
 * GET /api/gym/sessions/:sessionId
 * Public access - no authentication required
 */
export const getGymSessionById = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = await gymService.getGymSessionById(sessionId);

    if (!session) {
      return res.status(404).json({ message: 'Gym session not found' });
    }

    return res.status(200).json({
      id: session._id,
      date: session.date,
      durationMinutes: session.durationMinutes,
      type: session.type,
      maxParticipants: session.maxParticipants,
      createdAt: session.createdAt
    });

  } catch (err) {
    console.error('Get gym session error:', err);
    
    // Handle invalid ObjectId
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid session ID format' });
    }
    
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Get all available session types
 * GET /api/gym/session-types
 * Public access - no authentication required
 */
export const getSessionTypes = async (req, res) => {
  try {
    const sessionTypes = await gymService.getSessionTypes();

    return res.status(200).json({ 
      count: sessionTypes.length,
      sessionTypes 
    });

  } catch (err) {
    console.error('Get session types error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Create a new gym session
 * POST /api/gym/sessions
 * Restricted to Event Office role
 */
export const createGymSession = async (req, res) => {
  try {
    const { error, value } = createGymSessionSchema.validate(req.body, { abortEarly: false });
    if (error) {
      const errors = error.details.map(d => d.message);
      return res.status(400).json({ message: errors[0], errors });
    }

    const payload = value;

    const session = await gymService.createGymSession(payload);

    return res.status(201).json({
      message: 'Gym session created successfully',
      data: {
        id: session._id,
        date: session.date,
        durationMinutes: session.durationMinutes,
        type: session.type,
        maxParticipants: session.maxParticipants,
      }
     
    });
  } catch (err) {
    console.error('Create gym session error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Delete/Cancel a gym session
 * DELETE /api/gym/sessions/:sessionId
 * Restricted to Event Office role
 */
export const deleteGymSession = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = await gymService.deleteGymSession(sessionId);

    if (!session) {
      return res.status(404).json({ message: 'Gym session not found' });
    }

    return res.status(200).json({
      message: 'Gym session deleted successfully',
      data: {
        id: session._id,
        date: session.date,
        type: session.type
      }
    });

  } catch (err) {
    console.error('Delete gym session error:', err);
    
    // Handle invalid ObjectId
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid session ID format' });
    }
    
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Update a gym session
 * PATCH /api/gym/sessions/:sessionId
 * Restricted to Event Office role
 */
export const updateGymSession = async (req, res) => {
  try {
    const { sessionId } = req.params;

    // Validate update data
    const { error, value } = updateGymSessionSchema.validate(req.body, { abortEarly: false });
    if (error) {
      const errors = error.details.map(d => d.message);
      return res.status(400).json({ message: errors[0], errors });
    }

    // Update the session
    const session = await gymService.updateGymSession(sessionId, value);

    if (!session) {
      return res.status(404).json({ message: 'Gym session not found' });
    }

    return res.status(200).json({
      message: 'Gym session updated successfully',
      data: {
        id: session._id,
        date: session.date,
        durationMinutes: session.durationMinutes,
        type: session.type,
        maxParticipants: session.maxParticipants
      }
    });

  } catch (err) {
    console.error('Update gym session error:', err);
    
    // Handle invalid ObjectId
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid session ID format' });
    }
    
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Register for a gym session
 * POST /api/gym/sessions/:sessionId/register
 * Authenticated - requires Student, Staff, TA, or Professor role
 */
export const registerForGymSession = async (req, res) => {
  try {
    // Validate session ID
    const { error: paramError } = sessionIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    // Validate registration data
    const { error, value } = gymRegistrationSchema.validate(req.body, { abortEarly: false });
    if (error) {
      const errors = error.details.map(d => d.message);
      return res.status(400).json({ message: errors[0], errors });
    }

    const { sessionId } = req.params;
    const userId = req.user._id;

    const registration = await gymService.registerForGymSession(sessionId, userId, value);

    return res.status(201).json({
      message: 'Successfully registered for gym session',
      registration: {
        id: registration._id,
        status: registration.status,
        registeredAt: registration.registeredAt,
        gymSession: registration.gymSession,
        user: registration.user
      }
    });

  } catch (err) {
    // Handle specific error messages
    if (err.message.includes('not found')) {
      return res.status(404).json({ message: err.message });
    }
    if (err.message.includes('already registered') || 
        err.message.includes('maximum capacity') ||
        err.message.includes('1 hour')) {
      return res.status(400).json({ message: err.message });
    }
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid session ID format' });
    }
    
    // Only log unexpected errors
    console.error('Register for gym session error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Cancel gym registration
 * DELETE /api/gym/sessions/:sessionId/register
 * Authenticated - requires Student, Staff, TA, or Professor role
 */
export const cancelGymRegistration = async (req, res) => {
  try {
    // Validate session ID
    const { error: paramError } = sessionIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    const { sessionId } = req.params;
    const userId = req.user._id;

    const registration = await gymService.cancelGymRegistration(sessionId, userId);

    return res.status(200).json({
      message: 'Gym registration cancelled successfully',
      registration: {
        id: registration._id,
        status: registration.status,
        cancelledAt: registration.cancelledAt,
        gymSession: registration.gymSession
      }
    });

  } catch (err) {
    // Handle specific error messages
    if (err.message.includes('not found')) {
      return res.status(404).json({ message: err.message });
    }
    if (err.message.includes('Cannot cancel')) {
      return res.status(400).json({ message: err.message });
    }
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid session ID format' });
    }
    
    // Only log unexpected errors
    console.error('Cancel gym registration error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Get user's gym registrations
 * GET /api/gym/registrations
 * Authenticated - requires Student, Staff, TA, or Professor role
 */
export const getMyGymRegistrations = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = getRegistrationsQuerySchema.validate(req.query, { abortEarly: false });
    if (error) {
      const errors = error.details.map(d => d.message);
      return res.status(400).json({ message: errors[0], errors });
    }

    const userId = req.user._id;
    const result = await gymService.getUserGymRegistrations(userId, value);

    return res.status(200).json({
      message: 'Gym registrations retrieved successfully',
      ...result
    });

  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid user ID format' });
    }
    
    // Only log unexpected errors
    console.error('Get gym registrations error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Check if user is registered for a gym session
 * GET /api/gym/sessions/:sessionId/check
 * Authenticated - requires Student, Staff, TA, or Professor role
 */
export const checkGymRegistration = async (req, res) => {
  try {
    // Validate session ID
    const { error: paramError } = sessionIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    const { sessionId } = req.params;
    const userId = req.user._id;

    const registration = await gymService.checkUserGymRegistration(sessionId, userId);

    if (!registration) {
      return res.status(200).json({
        isRegistered: false,
        registration: null
      });
    }

    return res.status(200).json({
      isRegistered: true,
      registration: {
        id: registration._id,
        status: registration.status,
        registeredAt: registration.registeredAt,
        gymSession: registration.gymSession
      }
    });

  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid session ID format' });
    }
    
    // Only log unexpected errors
    console.error('Check gym registration error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Get all registrations for a gym session (Admin/EventOffice only)
 * GET /api/gym/sessions/:sessionId/registrations
 * Restricted to Admin and EventOffice roles
 */
export const getGymSessionRegistrations = async (req, res) => {
  try {
    // Validate session ID
    const { error: paramError } = sessionIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    // Validate query parameters
    const { error, value } = getRegistrationsQuerySchema.validate(req.query, { abortEarly: false });
    if (error) {
      const errors = error.details.map(d => d.message);
      return res.status(400).json({ message: errors[0], errors });
    }

    const { sessionId } = req.params;
    const result = await gymService.getGymSessionRegistrations(sessionId, value);

    return res.status(200).json({
      message: 'Gym session registrations retrieved successfully',
      ...result
    });

  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid session ID format' });
    }
    
    // Only log unexpected errors
    console.error('Get gym session registrations error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
