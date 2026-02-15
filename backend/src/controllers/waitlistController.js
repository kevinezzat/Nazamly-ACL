import * as waitlistService from '../services/waitlistService.js';
import { eventIdParamSchema, getWaitlistQuerySchema } from '../validators/waitlistValidator.js';

/**
 * Join waitlist for an event
 * POST /api/waitlist/:eventId
 * Allowed roles: Student, Staff, TA, Professor
 */
export const joinWaitlistHandler = async (req, res) => {
  try {
    // Validate event ID
    const { error: paramError } = eventIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    const { eventId } = req.params;
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const waitlistEntry = await waitlistService.addToWaitlist(eventId, userId);

    res.status(201).json({
      message: 'Successfully added to waitlist',
      waitlistEntry
    });
  } catch (error) {
    console.error('Error joining waitlist:', error);
    
    // Specific error messages
    if (error.message.includes('not found')) {
      return res.status(404).json({ message: error.message });
    }
    if (error.message.includes('already')) {
      return res.status(400).json({ message: error.message });
    }
    if (error.message.includes('full') || error.message.includes('deadline') || 
        error.message.includes('started') || error.message.includes('available spots')) {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error while joining waitlist' });
  }
};

/**
 * Leave waitlist for an event
 * DELETE /api/waitlist/:eventId
 * Allowed roles: Student, Staff, TA, Professor
 */
export const leaveWaitlistHandler = async (req, res) => {
  try {
    // Validate event ID
    const { error: paramError } = eventIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    const { eventId } = req.params;
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    await waitlistService.removeFromWaitlist(eventId, userId);

    res.status(200).json({
      message: 'Successfully removed from waitlist'
    });
  } catch (error) {
    console.error('Error leaving waitlist:', error);
    
    if (error.message.includes('not on the waitlist')) {
      return res.status(404).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error while leaving waitlist' });
  }
};

/**
 * Get user's waitlisted events
 * GET /api/waitlist/my-waitlist
 * Allowed roles: Student, Staff, TA, Professor
 */
export const getMyWaitlistHandler = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = getWaitlistQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({ 
        message: 'Invalid query parameters',
        errors: error.details.map(d => d.message)
      });
    }

    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const result = await waitlistService.getUserWaitlist(userId, value);

    res.status(200).json({
      message: 'Waitlist retrieved successfully',
      data: result.waitlistEntries,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error fetching waitlist:', error);
    res.status(500).json({ message: 'Server error while fetching waitlist' });
  }
};

/**
 * Check if user is on waitlist for a specific event
 * GET /api/waitlist/:eventId/check
 * Allowed roles: Student, Staff, TA, Professor
 */
export const checkWaitlistStatusHandler = async (req, res) => {
  try {
    // Validate event ID
    const { error: paramError } = eventIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    const { eventId } = req.params;
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const waitlistStatus = await waitlistService.checkWaitlistStatus(eventId, userId);

    res.status(200).json({
      success: true,
      isOnWaitlist: !!waitlistStatus,
      waitlistStatus
    });
  } catch (error) {
    console.error('Error checking waitlist status:', error);
    res.status(500).json({ message: 'Server error while checking waitlist status' });
  }
};

/**
 * Get all waitlisted users for an event (Admin/EventOffice only)
 * GET /api/waitlist/event/:eventId
 * Allowed roles: Admin, EventOffice
 */
export const getEventWaitlistHandler = async (req, res) => {
  try {
    // Validate event ID
    const { error: paramError } = eventIdParamSchema.validate(req.params);
    if (paramError) {
      return res.status(400).json({ message: paramError.details[0].message });
    }

    const { eventId } = req.params;

    const waitlistEntries = await waitlistService.getEventWaitlist(eventId);
    const waitlistCount = await waitlistService.getWaitlistCount(eventId);

    res.status(200).json({
      message: 'Event waitlist retrieved successfully',
      data: waitlistEntries,
      count: waitlistCount
    });
  } catch (error) {
    console.error('Error fetching event waitlist:', error);
    res.status(500).json({ message: 'Server error while fetching event waitlist' });
  }
};
