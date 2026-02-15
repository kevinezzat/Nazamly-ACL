import Favorite from '../models/Favorite.js';
import Event from '../models/Event.js';

/**
 * Add an event to user's favorites
 * @param {string} eventId - Event ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Created favorite
 */
export const addFavorite = async (eventId, userId) => {
  // 1. Check if event exists
  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error('Event not found');
  }

  // 2. Check if already favorited
  const existingFavorite = await Favorite.findOne({
    user: userId,
    event: eventId
  });

  if (existingFavorite) {
    throw new Error('Event is already in your favorites');
  }

  // 3. Create favorite
  const favorite = new Favorite({
    user: userId,
    event: eventId
  });

  await favorite.save();

  // 4. Return populated favorite
  return await Favorite.findById(favorite._id)
    .populate('event', 'name type location startDate endDate status description professorName')
    .lean();
};

/**
 * Remove an event from user's favorites
 * @param {string} eventId - Event ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Result message
 */
export const removeFavorite = async (eventId, userId) => {
  const favorite = await Favorite.findOne({
    user: userId,
    event: eventId
  });

  if (!favorite) {
    throw new Error('Event is not in your favorites');
  }

  await Favorite.findByIdAndDelete(favorite._id);

  return { message: 'Event removed from favorites successfully' };
};

/**
 * Get user's favorite events with pagination and filtering
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Favorites with pagination
 */
export const getUserFavorites = async (userId, options = {}) => {
  const {
    page = 1,
    limit = 20,
    type,
    status
  } = options;

  const skip = (page - 1) * limit;

  // Build match stage for aggregation
  const matchStage = { user: userId };

  // First get all favorites for the user
  const favorites = await Favorite.find(matchStage)
    .populate({
      path: 'event',
      select: 'name type location startDate endDate status description professorName capacity price averageRating totalRatings',
      match: {
        ...(type && { type }),
        ...(status && { status })
      }
    })
    .sort({ addedAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  // Filter out favorites where event was deleted or doesn't match filters
  const filteredFavorites = favorites.filter(fav => fav.event !== null);

  // Count total favorites (with filters applied)
  const allFavorites = await Favorite.find(matchStage)
    .populate({
      path: 'event',
      select: '_id',
      match: {
        ...(type && { type }),
        ...(status && { status })
      }
    })
    .lean();

  const totalCount = allFavorites.filter(fav => fav.event !== null).length;

  return {
    favorites: filteredFavorites,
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
 * Check if an event is in user's favorites
 * @param {string} eventId - Event ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Favorite status
 */
export const checkFavorite = async (eventId, userId) => {
  const favorite = await Favorite.findOne({
    user: userId,
    event: eventId
  });

  return {
    isFavorited: !!favorite,
    favorite: favorite || null
  };
};

/**
 * Get count of users who favorited an event
 * @param {string} eventId - Event ID
 * @returns {Promise<number>} Count of favorites
 */
export const getEventFavoriteCount = async (eventId) => {
  const count = await Favorite.countDocuments({ event: eventId });
  return count;
};

/**
 * Attach isFavorite flag to a single event or array of events
 * @param {Object|Array} events - Single event or array of events
 * @param {string} userId - User ID to check favorites for
 * @returns {Promise<Object|Array>} Event(s) with isFavorite flag
 */
export const attachIsFavorite = async (events, userId) => {
  if (!userId) {
    // If no user, set all to false
    if (Array.isArray(events)) {
      return events.map(event => ({ ...event, isFavorite: false }));
    }
    return { ...events, isFavorite: false };
  }

  const isArray = Array.isArray(events);
  const eventList = isArray ? events : [events];

  if (eventList.length === 0) {
    return isArray ? [] : null;
  }

  // Get all event IDs
  const eventIds = eventList.map(event => event._id || event.id);

  // Fetch all favorites for these events and this user in one query
  const favorites = await Favorite.find({
    user: userId,
    event: { $in: eventIds }
  }).select('event').lean();

  // Create a Set of favorited event IDs for O(1) lookup
  const favoritedEventIds = new Set(
    favorites.map(fav => fav.event.toString())
  );

  // Attach isFavorite flag to each event
  const enrichedEvents = eventList.map(event => {
    const eventId = (event._id || event.id).toString();
    return {
      ...event,
      isFavorite: favoritedEventIds.has(eventId)
    };
  });

  return isArray ? enrichedEvents : enrichedEvents[0];
};
