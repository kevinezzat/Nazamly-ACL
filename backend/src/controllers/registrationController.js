import * as registrationService from '../services/registrationService.js';
import { 
  registerForEventSchema, 
  getRegistrationsQuerySchema,
  eventIdParamSchema,
  rateEventSchema
} from '../validators/registrationValidator.js';

/**
 * Register for an event (Workshop or Trip)
 * POST /api/registrations/:eventId
 * Allowed roles: Student, Staff, TA, Professor
 */
export const registerForEventHandler = async (req, res) => {
  try {
    // Validate event ID
    const { error: paramError } = eventIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    // Validate request body
    const { error, value } = registerForEventSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const { eventId } = req.params;
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    // Defensive check: ensure authenticated user is attached by middleware
    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const userRole = req.user.role;

    // Add role to registration data
    const registrationData = {
      ...value,
      role: userRole
    };

    const registration = await registrationService.registerForEvent(
      eventId,
      userId,
      registrationData
    );

    res.status(201).json({
      message: 'Successfully registered for event',
      registration
    });
  } catch (error) {
    console.error('Error registering for event:', error);
    res.status(error.message.includes('not found') ? 404 : 400).json({ 
      message: error.message 
    });
  }
};

/**
 * Cancel event registration
 * DELETE /api/registrations/:eventId
 * Allowed roles: Student, Staff, TA, Professor
 */
export const cancelRegistrationHandler = async (req, res) => {
  try {
    // Validate event ID
    const { error: paramError } = eventIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    const { eventId } = req.params;
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;


    const registration = await registrationService.cancelRegistration(eventId, userId);

    res.status(200).json({
      message: 'Registration cancelled successfully',
      registration
    });
  } catch (error) {
    console.error('Error cancelling registration:', error);
    res.status(error.message.includes('not found') ? 404 : 400).json({ 
      message: error.message 
    });
  }
};

/**
 * Get user's own registrations
 * GET /api/registrations/my-registrations
 * Allowed roles: Student, Staff, TA, Professor
 */
export const getMyRegistrationsHandler = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = getRegistrationsQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({ 
        message: 'Invalid query parameters',
        errors: error.details.map(d => d.message)
      });
    }

    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;


    const result = await registrationService.getUserRegistrations(userId, value);

    res.status(200).json({
      message: 'Registrations retrieved successfully',
      data: result.registrations,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error fetching registrations:', error);
    res.status(500).json({ message: 'Server error while fetching registrations' });
  }
};

/**
 * Check if user is registered for a specific event
 * GET /api/registrations/:eventId/check
 * Allowed roles: Student, Staff, TA, Professor
 */
export const checkRegistrationHandler = async (req, res) => {
  try {
    // Validate event ID
    const { error: paramError } = eventIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    const { eventId } = req.params;
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;


    const registration = await registrationService.checkRegistration(eventId, userId);

    res.status(200).json({
      isRegistered: !!registration,
      registration: registration || null
    });
  } catch (error) {
    console.error('Error checking registration:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get all registrations for a specific event (Admin/EventOffice only)
 * GET /api/registrations/event/:eventId
 * Allowed roles: Admin, EventOffice
 */
export const getEventRegistrationsHandler = async (req, res) => {
  try {
    // Validate event ID
    const { error: paramError } = eventIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    // Validate query parameters
    const { error, value } = getRegistrationsQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({ 
        message: 'Invalid query parameters',
        errors: error.details.map(d => d.message)
      });
    }

    const { eventId } = req.params;

    const result = await registrationService.getEventRegistrations(eventId, value);

    res.status(200).json({
      message: 'Event registrations retrieved successfully',
      data: result.registrations,
      stats: result.stats,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error fetching event registrations:', error);
    res.status(500).json({ message: 'Server error while fetching registrations' });
  }
};

/**
 * Rate an event
 * POST /api/registrations/:eventId/rate
 * Allowed roles: Student, Staff, TA, Professor
 */
export const rateEventHandler = async (req, res) => {
  try {
    // Validate event ID
    const { error: paramError } = eventIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    // Validate request body
    const { error, value } = rateEventSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const { eventId } = req.params;
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const { rating, review } = value;

    const updatedRegistration = await registrationService.rateEvent(
      eventId,
      userId,
      rating,
      review
    );

    res.status(200).json({
      message: 'Event rated successfully',
      registration: updatedRegistration
    });
  } catch (error) {
    console.error('Error rating event:', error);
    res.status(error.message.includes('not found') ? 404 : 400).json({ 
      message: error.message 
    });
  }
};

/**
 * Get all ratings for an event (public)
 * GET /api/registrations/:eventId/ratings
 * No authentication required
 */
export const getEventRatingsHandler = async (req, res) => {
  try {
    // Validate event ID
    const { error: paramError } = eventIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    const { eventId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const result = await registrationService.getEventRatings(eventId, { 
      page: parseInt(page), 
      limit: parseInt(limit) 
    });

    res.status(200).json({
      message: 'Ratings retrieved successfully',
      data: result.ratings,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error fetching ratings:', error);
    res.status(500).json({ message: 'Server error while fetching ratings' });
  }
};



