import api from '../utils/api';

/**
 * Join waitlist for an event
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} API response
 */
export async function joinWaitlist(eventId) {
  try {
    const response = await api.post(`/waitlist/${eventId}`);
    return {
      success: true,
      data: response.data,
      message: response.data.message || 'Successfully joined waitlist'
    };
  } catch (error) {
    console.error('Error joining waitlist:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to join waitlist'
    };
  }
}

/**
 * Leave waitlist for an event
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} API response
 */
export async function leaveWaitlist(eventId) {
  try {
    const response = await api.delete(`/waitlist/${eventId}`);
    return {
      success: true,
      message: response.data.message || 'Successfully left waitlist'
    };
  } catch (error) {
    console.error('Error leaving waitlist:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to leave waitlist'
    };
  }
}

/**
 * Get user's waitlisted events
 * @param {Object} params - Query parameters (page, limit)
 * @returns {Promise<Object>} Waitlisted events with pagination
 */
export async function getMyWaitlist({ page = 1, limit = 10 } = {}) {
  try {
    const response = await api.get('/waitlist/my-waitlist', {
      params: { page, limit }
    });
    return {
      success: true,
      items: response.data.data || [],
      pagination: response.data.pagination || {},
      message: response.data.message
    };
  } catch (error) {
    console.error('Error fetching waitlist:', error);
    return {
      success: false,
      items: [],
      pagination: {},
      message: error.response?.data?.message || 'Failed to fetch waitlist'
    };
  }
}

/**
 * Check if user is on waitlist for a specific event
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} Waitlist status
 */
export async function checkWaitlistStatus(eventId) {
  try {
    const response = await api.get(`/waitlist/${eventId}/check`);
    return {
      success: true,
      isOnWaitlist: response.data.isOnWaitlist || false,
      waitlistStatus: response.data.waitlistStatus || null
    };
  } catch (error) {
    console.error('Error checking waitlist status:', error);
    return {
      success: false,
      isOnWaitlist: false,
      waitlistStatus: null
    };
  }
}

/**
 * Get all waitlisted users for an event (Admin/EventOffice only)
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} Waitlist entries
 */
export async function getEventWaitlist(eventId) {
  try {
    const response = await api.get(`/waitlist/event/${eventId}`);
    return {
      success: true,
      data: response.data.data || [],
      count: response.data.count || 0,
      message: response.data.message
    };
  } catch (error) {
    console.error('Error fetching event waitlist:', error);
    return {
      success: false,
      data: [],
      count: 0,
      message: error.response?.data?.message || 'Failed to fetch event waitlist'
    };
  }
}

/**
 * Helper function to convert waitlist entry to event-like object for UI
 * @param {Object} waitlistEntry - Waitlist entry from API
 * @returns {Object} Event object
 */
export function waitlistEntryToEvent(waitlistEntry) {
  const event = waitlistEntry.event || {};
  return {
    ...event,
    _id: event._id || event.id,
    id: event._id || event.id,
    // Add waitlist-specific metadata
    _waitlistMeta: {
      addedAt: waitlistEntry.addedAt,
      position: waitlistEntry.waitlistPosition,
      registeredCount: waitlistEntry.registeredCount,
      spotsAvailable: waitlistEntry.spotsAvailable
    }
  };
}
