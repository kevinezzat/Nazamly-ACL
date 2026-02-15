/**
 * Court controller
 * Handles court-related HTTP requests
 * Uses relational Reservation model for scalability
 */

import * as courtService from '../services/courtService.js';
import { getAvailableCourtsSchema, getAvailableSlotsSchema, createReservationSchema } from '../validators/courtValidator.js';

/**
 * Get all courts with optional filtering
 * GET /api/courts
 * Query params: type, status, date, page, limit
 * Authenticated - requires Student, Staff, TA, Professor, or EventOffice role
 */
export const getAvailableCourts = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = getAvailableCourtsSchema.validate(req.query, { abortEarly: false });

    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        success: false,
        message: errors[0],
        errors: errors
      });
    }

    // Call service to get courts
    const result = await courtService.getAllCourts(value);

    return res.status(200).json({
      success: true,
      ...result
    });

  } catch (err) {
    console.error('Unexpected error in getAvailableCourts:', err);
    res.status(500).json({ 
      success: false,
      message: 'Failed to retrieve courts. Please try again.',
      ...(process.env.NODE_ENV === 'development' && { error: err.message })
    });
  }
};

/**
 * Get a specific court by ID
 * GET /api/courts/:courtId
 * Authenticated - requires Student, Staff, TA, Professor, or EventOffice role
 */
export const getCourtById = async (req, res) => {
  try {
    const { courtId } = req.params;

    const court = await courtService.getCourtById(courtId);

    if (!court) {
      return res.status(404).json({ 
        success: false,
        message: 'Court not found' 
      });
    }

    return res.status(200).json({ 
      success: true,
      court 
    });

  } catch (err) {
    // Handle invalid ObjectId
    if (err.name === 'CastError') {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid court ID format' 
      });
    }
    
    console.error('Unexpected error in getCourtById:', err);
    res.status(500).json({ 
      success: false,
      message: 'Failed to retrieve court details. Please try again.',
      ...(process.env.NODE_ENV === 'development' && { error: err.message })
    });
  }
};

/**
 * Get available time slots for a specific court
 * GET /api/courts/:courtId/available-slots
 * Query params: date (YYYY-MM-DD)
 * Authenticated - requires Student, Staff, TA, Professor, or EventOffice role
 */
export const getCourtAvailableSlots = async (req, res) => {
  try {
    const { courtId } = req.params;
    const { date } = req.query;

    // Validate query parameters
    const { error, value } = getAvailableSlotsSchema.validate({ date }, { abortEarly: false });

    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        success: false,
        message: errors[0],
        errors: errors
      });
    }

    // Get available slots from service
    const slots = await courtService.getAvailableSlots(courtId, value.date);

    if (slots === null) {
      return res.status(404).json({ 
        success: false,
        message: 'Court not found' 
      });
    }

    return res.status(200).json({ 
      success: true,
      courtId,
      date: value.date,
      slots,
      totalSlots: slots.length,
      availableCount: slots.filter(s => s.isAvailable).length
    });

  } catch (err) {
    // Handle invalid ObjectId
    if (err.name === 'CastError') {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid court ID format' 
      });
    }
    
    console.error('Unexpected error in getCourtAvailableSlots:', err);
    res.status(500).json({ 
      success: false,
      message: 'Failed to retrieve available slots. Please try again.',
      ...(process.env.NODE_ENV === 'development' && { error: err.message })
    });
  }
};

/**
 * Create a new court reservation
 * POST /api/courts/:courtId/reserve
 * Body: { date, startTime }
 * Authenticated - requires Student, Staff, TA, Professor, or EventOffice role
 */
export const reserveCourt = async (req, res) => {
  try {
    const { courtId } = req.params;
    const { date, startTime } = req.body;
    const userId = req.user._id; // From authentication middleware

    // Validate request body
    const { error, value } = createReservationSchema.validate({ date, startTime }, { abortEarly: false });

    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        success: false,
        message: errors[0],
        errors: errors
      });
    }

    // Create reservation through service
    const reservation = await courtService.createReservation(
      courtId,
      userId,
      value.date,
      value.startTime
    );

    return res.status(201).json({
      success: true,
      message: 'Reservation created successfully',
      reservation
    });

  } catch (err) {
    // Handle invalid ObjectId
    if (err.name === 'CastError') {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid court ID format' 
      });
    }

    // Handle validation errors
    if (err.message.includes('Invalid start time') || 
        err.message.includes('Court not found') || 
        err.message.includes('Court is currently')) {
      return res.status(400).json({ 
        success: false,
        message: err.message 
      });
    }

    // Handle conflict (slot already booked)
    if (err.message.includes('already booked')) {
      return res.status(409).json({ 
        success: false,
        message: 'This time slot is already booked',
        code: 'SLOT_ALREADY_BOOKED'
      });
    }

    // Handle unique constraint violations (race condition double-booking)
    if (err.code === 11000) {
      return res.status(409).json({ 
        success: false,
        message: 'This time slot was just booked by another user. Please choose a different slot.',
        code: 'RACE_CONDITION'
      });
    }
    
    // Log unexpected errors
    console.error('Unexpected error in reserveCourt:', err);
    res.status(500).json({ 
      success: false,
      message: 'An error occurred while processing your reservation. Please try again.',
      ...(process.env.NODE_ENV === 'development' && { error: err.message })
    });
  }
};
