import * as favoriteService from '../services/favoriteService.js';
import {
  eventIdParamSchema,
  getFavoritesQuerySchema
} from '../validators/favoriteValidator.js';

/**
 * Add an event to favorites
 * POST /api/favorites/:eventId
 * Allowed roles: Student, Staff, TA, Professor
 */
export const addFavoriteHandler = async (req, res) => {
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

    const favorite = await favoriteService.addFavorite(eventId, userId);

    res.status(201).json({
      message: 'Event added to favorites successfully',
      favorite
    });
  } catch (error) {
    console.error('Error adding favorite:', error);
    res.status(error.message.includes('not found') ? 404 : 400).json({
      message: error.message
    });
  }
};

/**
 * Remove an event from favorites
 * DELETE /api/favorites/:eventId
 * Allowed roles: Student, Staff, TA, Professor
 */
export const removeFavoriteHandler = async (req, res) => {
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

    const result = await favoriteService.removeFavorite(eventId, userId);

    res.status(200).json(result);
  } catch (error) {
    console.error('Error removing favorite:', error);
    res.status(error.message.includes('not found') || error.message.includes('not in') ? 404 : 400).json({
      message: error.message
    });
  }
};

/**
 * Get user's favorite events
 * GET /api/favorites
 * Allowed roles: Student, Staff, TA, Professor
 */
export const getUserFavoritesHandler = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = getFavoritesQuerySchema.validate(req.query);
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

    const result = await favoriteService.getUserFavorites(userId, value);

    res.status(200).json({
      message: 'Favorites retrieved successfully',
      data: result.favorites,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error fetching favorites:', error);
    res.status(500).json({ message: 'Server error while fetching favorites' });
  }
};

/**
 * Check if an event is in user's favorites
 * GET /api/favorites/:eventId/check
 * Allowed roles: Student, Staff, TA, Professor
 */
export const checkFavoriteHandler = async (req, res) => {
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

    const result = await favoriteService.checkFavorite(eventId, userId);

    res.status(200).json(result);
  } catch (error) {
    console.error('Error checking favorite:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
