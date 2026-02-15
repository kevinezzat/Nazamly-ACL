// src/services/gymService.js
import api from '../utils/api';

/**
 * Front-end call for monthly gym schedule
 * @param {{month?: string, types?: string[]}} params
 * month = "YYYY-MM" (e.g., "2025-10")
 * types = ["yoga","pilates",...]
 * Now uses authenticated API calls
 */
export async function getGymSchedule({ month, types = [] } = {}) {
  // Use new consolidated endpoint with authentication
  return getGymSessions({ view: 'schedule', month, types });
}

/**
 * Consolidated endpoint for gym sessions (NEW - replaces schedule and upcoming)
 * Uses authenticated axios API
 * @param {Object} params
 * @param {string} params.view - 'schedule' or 'upcoming'
 * @param {string} params.month - YYYY-MM (required for schedule view)
 * @param {string[]} params.types - lower-case session type labels (e.g., ['yoga','pilates'])
 * @param {number} params.limit - max sessions to return (for upcoming view)
 */
export async function getGymSessions({ view = 'schedule', month, types = [], limit } = {}) {
  try {
    const params = { view };
    
    if (view === 'schedule' && month) {
      const [y, m] = month.split('-').map(Number);
      if (!isNaN(y) && !isNaN(m)) {
        params.month = m;
        params.year = y;
      }
    }
    
    if (view === 'upcoming' && limit) {
      params.limit = limit;
    }
    
    // Single sessionType filter if types array has one item
    if (types && types.length === 1) {
      params.sessionType = types[0];
    }
    
    const response = await api.get('/gym/sessions', { params });
    
    // Map response to consistent format
    const raw = response.data?.sessions || response.data?.data || [];
    const items = raw.map(e => {
      const sd = e.date || e.startDate;
      let ed = e.endDate;
      if (!ed && sd && e.durationMinutes) {
        try {
          const d0 = new Date(sd);
          if (!isNaN(d0.getTime())) ed = new Date(d0.getTime() + Number(e.durationMinutes) * 60000).toISOString();
        } catch {
          // ignore date parse errors
        }
      }
      return {
        id: e._id || e.id,
        type: (e.sessionType || e.type || '').toLowerCase(),
        // Only set title when the backend provides a name/title.
        // Avoid forcing a default 'Gym Session' here so UI can prefer the session type when name is absent.
        title: e.name || undefined,
        startsAt: sd,
        endsAt: ed,
        location: e.location,
        coach: e.professorName || e.instructor || null,
        imageUrl: e.imageUrl || null,
        description: e.description || '',
        durationMinutes: e.durationMinutes,
        maxParticipants: e.maxParticipants,
        date: e.date,
      };
    });
    
    // Apply local subtype filter if multiple types provided
    const lowered = (types || []).map(t => t.toLowerCase());
    const filtered = lowered.length > 1 ? items.filter(i => lowered.includes(i.type)) : items;
    
    return { success: true, items: filtered, total: filtered.length, originalTotal: items.length };
  } catch (err) {
    // Handle authentication errors
    if (err?.status === 401 || err?.status === 403) {
      return { success: false, message: err?.message || 'Authentication required', authError: true };
    }
    if (err?.status === 404 || err?.status >= 500) {
      return { success: false, notReady: true, message: 'Gym sessions API not ready' };
    }
    return { success: false, message: err?.message || 'Network error' };
  }
}

/**
 * Delete/Cancel a gym session
 * @param {string} sessionId - The ID of the gym session to delete
 * @returns {Promise<Object>} Response object with success status
 */
export async function deleteGymSession(sessionId) {
  try {
    const response = await api.delete(`/gym/sessions/${sessionId}`);
    return {
      success: true,
      message: response.data.message || 'Gym session deleted successfully',
      data: response.data.data
    };
  } catch (err) {
    return {
      success: false,
      message: err.message || 'Network error while deleting gym session',
      status: err.status
    };
  }
}

/**
 * Get a gym session by ID
 * @param {string} sessionId - The ID of the gym session to get
 * @returns {Promise<Object>} Response object with success status and gym session data
 */
export async function getGymSessionById(sessionId) {
  try {
    const res = await api.get(`/gym/sessions/${sessionId}`)
    return { success: true, data: res.data }
  } catch (err) {
    if (err && err.response) {
      return { success: false, message: err.response.data?.message || `Failed to get gym session (${err.response.status})`, status: err.response.status }
    }
    return { success: false, message: err?.message || 'Network error while getting gym session' }
  }
}

/**
 * Update a gym session
 * @param {string} sessionId - The ID of the gym session to update
 * @param {Object} updateData - Data to update
 * @param {string} [updateData.date] - New date/time (ISO format)
 * @param {number} [updateData.durationMinutes] - New duration in minutes
 * @param {string} [updateData.type] - New session type
 * @param {number} [updateData.maxParticipants] - New max participants
 * @returns {Promise<Object>} Response object with success status
 */
export async function updateGymSession(sessionId, updateData) {
  try {
    const response = await api.patch(`/gym/sessions/${sessionId}`, updateData);
    return {
      success: true,
      message: response.data.message || 'Gym session updated successfully',
      data: response.data.data
    };
  } catch (err) {
    return {
      success: false,
      message: err.message || 'Network error while updating gym session',
      status: err.status
    };
  }
}

/**
 * Register for a gym session
 * POST /api/gym/sessions/:sessionId/register
 * @param {string} sessionId
 * @param {Object} userData - { firstName, lastName, email, universityId, role }
 */
export async function registerForSession(sessionId, userData) {
  try {
    const response = await api.post(`/gym/sessions/${sessionId}/register`, userData);
    return { success: true, data: response.data };
  } catch (err) {
    return { 
      success: false, 
      message: err.response?.data?.message || err.message || 'Registration failed' 
    };
  }
}

/**
 * Cancel a gym session registration
 * DELETE /api/gym/sessions/:sessionId/register
 * @param {string} sessionId
 */
export async function cancelSessionRegistration(sessionId) {
  try {
    const response = await api.delete(`/gym/sessions/${sessionId}/register`);
    return { success: true, data: response.data };
  } catch (err) {
    return { 
      success: false, 
      message: err.response?.data?.message || err.message || 'Cancellation failed' 
    };
  }
}

/**
 * Get current user's gym registrations
 * GET /api/gym/registrations
 */
export async function getMyRegistrations(params = {}) {
  try {
    const response = await api.get('/gym/registrations', { params });
    return { 
      success: true, 
      registrations: response.data.registrations || [],
      count: response.data.count 
    };
  } catch (err) {
    return { 
      success: false, 
      message: err.response?.data?.message || err.message || 'Failed to fetch registrations' 
    };
  }
}
