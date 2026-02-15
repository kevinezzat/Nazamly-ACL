import api from '../utils/api';

/**
 * Events Service
 * Standardized API wrappers using the shared axios client (utils/api)
 * Keeps consistent auth, baseURL, and error handling across the app.
 */

// Alias the shared API instance for consumers expecting `eventsAPI`
const eventsAPI = api;

/**
 * Upload hero image for an event
 * @param {string} eventId - Event ID
 * @param {File} file - Image file
 * @returns {Promise<Object>} Response data
 */
export const uploadHeroImage = async (eventId, file) => {
  try {
    const formData = new FormData();
    formData.append('heroImage', file);

    const response = await api.post(`/events/${eventId}/hero-image`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to upload hero image'
    };
  }
};

/**
 * Get authentication information for debugging
 * @returns {Object} Authentication status
 */
const getAuthStatus = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  // Prefer unified key 'token'; fall back to legacy 'authToken' or user.token
  const token = localStorage.getItem('token') || localStorage.getItem('authToken') || user.token;

  return {
    isAuthenticated: !!user && !!Object.keys(user).length,
    hasAuthToken: !!token,
    userRole: user.role || 'Unknown',
    userId: user._id || user.id || 'Unknown',
    userName: user.firstName || user.companyName || 'Unknown'
  };
};

/**
 * Set authentication token manually (if needed)
 * @param {string} token - JWT token
 */
const setAuthToken = (token) => {
  if (token) {
    // Write to both keys for backward compatibility
    localStorage.setItem('token', token);
    localStorage.setItem('authToken', token);
  } else {
    localStorage.removeItem('token');
    localStorage.removeItem('authToken');
  }
};

/**
 * Clear all authentication data
 */
const clearAuth = () => {
  localStorage.removeItem('user');
  localStorage.removeItem('token');
  localStorage.removeItem('authToken');
};

/**
 * Generic API call wrapper with consistent error handling
 * @param {Function} apiCall - Axios API call function
 * @param {string} operation - Description of the operation
 * @returns {Promise<Object>} Standardized response object
 */
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

const parseRetryAfter = (header) => {
  if (!header) return null;
  // Retry-After can be seconds or a HTTP-date
  const secs = parseInt(header, 10);
  if (!isNaN(secs)) return secs * 1000;
  const date = new Date(header);
  if (!isNaN(date.getTime())) return Math.max(0, date.getTime() - Date.now());
  return null;
}

const makeAPICall = async (apiCall, operation, opts = {}) => {
  const maxAttempts = opts.maxAttempts || 3;
  let attempt = 0;
  while (attempt < maxAttempts) {
    try {
      attempt += 1;
      const response = await apiCall();
      return {
        success: true,
        data: response.data,
        message: response.data?.message || `${operation} successful`,
        status: response.status,
      };
    } catch (error) {
      const status = error?.response?.status || error?.status || null;
      const serverMsg = error?.response?.data?.message || error?.response?.data?.error || null
      const detailed = serverMsg || error?.message || `Failed to ${operation.toLowerCase()}`

      // If rate-limited (429) or transient network error, attempt retry with backoff
      const isRateLimit = status === 429;
      const isNetworkError = !status || (error?.code && ['ECONNABORTED', 'ENOTFOUND', 'ECONNRESET', 'ETIMEDOUT'].includes(error.code));

      if ((isRateLimit || isNetworkError) && attempt < maxAttempts) {
        // Respect Retry-After header if provided
        const retryAfterMs = parseRetryAfter(error?.response?.headers?.['retry-after']);
        // Exponential backoff base (ms)
        const base = 500;
        const backoff = retryAfterMs != null ? retryAfterMs : Math.min(5000, base * (2 ** (attempt - 1)));
        // Add jitter
        const jitter = Math.floor(Math.random() * 300);
        const wait = backoff + jitter;
        if (import.meta.env && import.meta.env.DEV) {
          console.warn(`[eventsService] ${operation} attempt ${attempt} failed (${status}). Retrying in ${wait}ms`);
        }
        await sleep(wait);
        continue; // retry
      }

      // Non-retryable or exhausted attempts -> return structured error
      return {
        success: false,
        error: detailed,
        status,
        responseBody: error?.response?.data || null,
        isNetworkError: !!isNetworkError,
        isAuthError: status === 401 || status === 403,
      };
    }
  }
  // Shouldn't reach here, but return a failure
  return { success: false, error: `Failed to ${operation.toLowerCase()} after ${maxAttempts} attempts` };
};

/**
 * Create a new event (unified endpoint)
 * @param {Object} eventData - Event creation data
 * @param {string} eventData.type - Event type ('Bazaar', 'Trip', 'Conference', 'Workshop')
 * @param {string} eventData.name - Event name (2-200 chars)
 * @param {string} eventData.description - Event description (max 2000 chars)
 * @param {string} eventData.location - Event location
 * @param {string} eventData.startDate - ISO 8601 date string
 * @param {string} eventData.endDate - ISO 8601 date string
 * @param {*} eventData - Additional type-specific fields
 * @returns {Promise<Object>} API response
 */
export const createEvent = async (eventData) => {
  return makeAPICall(
    () => eventsAPI.post('/events', eventData),
    `Create ${eventData.type.toLowerCase()}`
  );
};

/**
 * Create a new bazaar event (legacy - use createEvent instead)
 * @deprecated Use createEvent with type: 'Bazaar'
 * @param {Object} bazaarData - Bazaar creation data
 * @param {string} bazaarData.name - Event name (2-200 chars)
 * @param {string} bazaarData.description - Event description (max 2000 chars)
 * @param {string} bazaarData.location - Event location
 * @param {string} bazaarData.startDate - ISO 8601 date string
 * @param {string} bazaarData.endDate - ISO 8601 date string
 * @param {string} bazaarData.registrationDeadline - ISO 8601 date string
 * @returns {Promise<Object>} API response
 */
export const createBazaar = async (bazaarData) => {
  return createEvent({ ...bazaarData, type: 'Bazaar' });
};

/**
 * Create a new trip event (legacy - use createEvent instead)
 * @deprecated Use createEvent with type: 'Trip'
 * @param {Object} tripData - Trip creation data
 * @param {string} tripData.name - Event name (2-200 chars)
 * @param {string} tripData.description - Event description (max 2000 chars)
 * @param {string} tripData.location - Event location
 * @param {string} tripData.startDate - ISO 8601 date string
 * @param {string} tripData.endDate - ISO 8601 date string
 * @param {string} tripData.registrationDeadline - ISO 8601 date string
 * @param {number} tripData.price - Trip price (min 0)
 * @param {number} [tripData.capacity] - Maximum participants (optional)
 * @returns {Promise<Object>} API response
 */
export const createTrip = async (tripData) => {
  return createEvent({ ...tripData, type: 'Trip' });
};

/**
 * Create a new conference event (legacy - use createEvent instead)
 * @deprecated Use createEvent with type: 'Conference'
 * @param {Object} conferenceData - Conference creation data
 * @param {string} conferenceData.name - Conference name (2-200 chars)
 * @param {string} conferenceData.description - Conference description (max 2000 chars)
 * @param {string} conferenceData.location - Conference location
 * @param {string} conferenceData.startDate - ISO 8601 date string
 * @param {string} conferenceData.endDate - ISO 8601 date string
 * @param {string} conferenceData.agenda - Conference agenda
 * @param {string} [conferenceData.websiteLink] - Conference website (optional)
 * @param {number} conferenceData.budget - Required budget (min 0)
 * @param {string} conferenceData.fundingSource - "External" or "GUC"
 * @param {string} [conferenceData.extraResources] - Additional resources (optional)
 * @returns {Promise<Object>} API response
 */
export const createConference = async (conferenceData) => {
  return createEvent({ ...conferenceData, type: 'Conference' });
};



export const createGymSession = async (gymData) => {
  console.log('Creating gym session with data:', gymData);
  return makeAPICall(
    () => eventsAPI.post('/gym/sessions', gymData),
    'Create gym session'
  );
};

/**
 * Get all events with optional filters and pagination
 * @param {Object} [params={}] - Query parameters
 * @param {string} [params.type] - Event type filter
 * @param {string} [params.status] - Event status filter
 * @param {number} [params.page] - Page number
 * @param {number} [params.limit] - Items per page
 * @param {string} [params.sort] - Sort field
 * @param {string} [params.order] - Sort order (asc/desc)
 * @returns {Promise<Object>} API response with events and pagination
 */
export const getAllEvents = async (params = {}) => {
  
  return makeAPICall(
    () => eventsAPI.get('/events', { params }),
    'Fetch all events'
  );
};

/**
 * Get events by specific type
 * @param {string} type - Event type (Bazaar, Trip, Conference, GymSession)
 * @param {Object} [params={}] - Additional query parameters
 * @returns {Promise<Object>} API response
 */
export const getEventsByType = async (type, params = {}) => {
  const queryParams = { ...params, type };
  return makeAPICall(
    () => eventsAPI.get('/events', { params: queryParams }),
    `Fetch ${type.toLowerCase()} events`
  );
};

/**
 * Get single event by ID
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} API response
 */
export const getEventById = async (eventId) => {
  // Try direct endpoint first and normalize common wrapper shapes
  if (import.meta.env && import.meta.env.DEV) console.info(`[eventsService] getEventById: trying /events/${eventId}`)
  const direct = await makeAPICall(
    () => eventsAPI.get(`/events/${eventId}`),
    'Fetch event details'
  );

  if (direct && direct.success) {
    const payload = direct.data;
    // payload may be: { message, data: { ...event } } OR { event: { ... } } OR raw event object
    let ev = null;
    if (payload && typeof payload === 'object') {
      if (payload.data && typeof payload.data === 'object') ev = payload.data;
      else if (payload.event && typeof payload.event === 'object') ev = payload.event;
      else if (payload.result && typeof payload.result === 'object') ev = payload.result;
      else if (payload._id || payload.id) ev = payload;
    }
    if (ev) return { success: true, data: ev, message: direct.message || 'Event retrieved' };
    // otherwise return full response as-is
    return direct;
  }

  // Fallback: if direct route not available or returned 404, page through events using the server's max limit (100)
  // Secondary fallback: some event types (e.g., Gym sessions) live under /gym/sessions/:id
  try {
    if (import.meta.env && import.meta.env.DEV) console.info(`[eventsService] getEventById: trying /gym/sessions/${eventId} as fallback`) 
    const gymResp = await makeAPICall(() => eventsAPI.get(`/gym/sessions/${eventId}`), 'Fetch gym session details');
    if (gymResp && gymResp.success) {
      const payload = gymResp.data;
      // payload may be wrapped: { data: { ... } } or raw session
      let ev = null;
      if (payload && typeof payload === 'object') {
        if (payload.data && typeof payload.data === 'object') ev = payload.data;
        else if (payload.session && typeof payload.session === 'object') ev = payload.session;
        else if (payload._id || payload.id) ev = payload;
      }
      if (ev) return { success: true, data: ev, message: 'Gym session retrieved' };
      return gymResp;
    }
  } catch (err) {
    // ignore and proceed to general fallback below
  }

  try {
    const limit = 100; // server enforces maximum limit <= 100
    const maxPages = 10; // safety cap (search up to 1000 items)
    for (let page = 1; page <= maxPages; page++) {
      const listResp = await makeAPICall(() => eventsAPI.get('/events', { params: { limit, page } }), 'Fetch events (fallback)');
      if (!listResp || !listResp.success) break;
      const data = listResp.data || listResp.data?.data || listResp.data?.events || []
      const items = Array.isArray(data) ? data : (data?.data || data?.events || [])
      const found = items.find(it => (it._id === eventId) || (it.id === eventId) || (String(it._id) === String(eventId)))
      if (found) {
        return { success: true, data: found, message: 'Event retrieved (fallback)'}
      }
      // stop if fewer results than limit -> no more pages
      if (!items || items.length < limit) break;
    }
  } catch {
    // ignore fallback errors, return original direct error
  }

  // Return the original response (which contains error info)
  return direct;
};

/**
 * Update event (if permissions allow)
 * @param {string} eventId - Event ID
 * @param {Object} updateData - Data to update
 * @returns {Promise<Object>} API response
 */
export const updateEvent = async (eventId, updateData) => {
  return makeAPICall(
    () => eventsAPI.put(`/events/${eventId}`, updateData),
    'Update event'
  );
};

/**
 * Delete event (if permissions allow)
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} API response
 */
export const deleteEvent = async (eventId) => {
  return makeAPICall(
    () => eventsAPI.delete(`/events/${eventId}`),
    'Delete event'
  );
};

/**
 * Archive an event (EventOffice only)
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} API response
 */
export const archiveEvent = async (eventId) => {
  return makeAPICall(
    () => eventsAPI.patch(`/events/${eventId}/archive`),
    'Archive event'
  );
};

/**
 * Unarchive an event (EventOffice only)
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} API response
 */
export const unarchiveEvent = async (eventId) => {
  return makeAPICall(
    () => eventsAPI.patch(`/events/${eventId}/unarchive`),
    'Unarchive event'
  );
};

/**
 * Auto-archive all past events (EventOffice only)
 * @returns {Promise<Object>} API response with count of archived events
 */
export const autoArchivePastEvents = async () => {
  return makeAPICall(
    () => eventsAPI.post('/events/archive/auto'),
    'Auto-archive past events'
  );
};

/**
 * Get archived events
 * @param {Object} [params={}] - Query parameters
 * @returns {Promise<Object>} API response with archived events
 */
export const getArchivedEvents = async (params = {}) => {
  // Use supported sortBy values and remove unsupported parameters
  const queryParams = { ...params };
  // Remove unsupported parameters
  delete queryParams.archived;
  // Ensure sortBy uses supported values
  if (queryParams.sortBy === 'archivedAt') {
    queryParams.sortBy = 'createdAt';
  }
  return makeAPICall(
    () => eventsAPI.get('/events', { params: queryParams }),
    'Fetch archived events'
  );
};

/**
 * Update event access restrictions (EventOffice only)
 * @param {string} eventId - Event ID
 * @param {string[]} restrictedTo - Array of roles: ['Student','Staff','TA','Professor','Vendor']
 * @returns {Promise<Object>} API response
 */
export const updateEventRestrictions = async (eventId, restrictedTo = []) => {
  return makeAPICall(
    () => eventsAPI.patch(`/events/${eventId}/restrictions`, { restrictedTo }),
    'Update event restrictions'
  );
};

// Convenience methods for specific event types
export const getBazaars = (params = {}) => getEventsByType('Bazaar', params);
export const getTrips = (params = {}) => getEventsByType('Trip', params);
export const getConferences = (params = {}) => getEventsByType('Conference', params);
export const getGymSessions = (params = {}) => getEventsByType('GymSession', params);

// Export the axios instance for advanced usage
export { eventsAPI };

// Export authentication utilities
export { getAuthStatus, setAuthToken, clearAuth };

// Default export with all methods
export default {
  createBazaar,
  createTrip,
  createConference,
  createGymSession,
  getAllEvents,
  getEventsByType,
  getEventById,
  updateEvent,
  deleteEvent,
  archiveEvent,
  unarchiveEvent,
  autoArchivePastEvents,
  getArchivedEvents,
  updateEventRestrictions,
  getBazaars,
  getTrips,
  getConferences,
  getGymSessions,
  getAuthStatus,
  setAuthToken,
  clearAuth,
  // Raw axios instance for custom calls
  api: eventsAPI
};

// Simple in-memory cache to avoid repeated requests during dev StrictMode and re-renders
const cache = new Map(); // key -> { expiry: number, value: { items, meta } }

/**
 * Fetch events from backend with optional query params.
 * - Debounced via cache (TTL) to reduce duplicate calls.
 * - Supports AbortController through `options.signal`.
 * @param {Object} params Query params (page, limit, type, status, location, startDateFrom, startDateTo, sortBy, sortOrder, search, eventName, professorName)
 * @param {Object} options { useCache?: boolean, ttl?: number, signal?: AbortSignal }
 * @returns {Promise<{items: any[], meta: any}>}
 */
export async function getEvents(params = {}, options = {}) {
  const { useCache = true, ttl = 30_000, signal } = options;
  const key = `events:${JSON.stringify(params || {})}`;

  if (useCache) {
    const cached = cache.get(key);
    if (cached && Date.now() < cached.expiry) {
      return cached.value;
    }
  }

  if (import.meta.env && import.meta.env.DEV) {
    console.info('[eventsService] GET /events', { params });
  }

  const res = await eventsAPI.get('/events', { params, signal }).catch((err) => {
    // Swallow aborts gracefully
    if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
      throw err; // Let caller handle abort without logging as error
    }
    throw err;
  });

  // Normalize result shape defensively based on API docs
  const data = res?.data || {};
  const items =
    (Array.isArray(data?.data) ? data.data : undefined) ||
    data?.data?.items ||
    data?.data?.events ||
    (Array.isArray(data) ? data : undefined) ||
    data?.events ||
    data?.items ||
    data?.results ||
    [];

  const meta = data?.data?.meta || data?.meta || data?.pagination || null;

  const value = { items, meta };
  if (useCache) {
    cache.set(key, { expiry: Date.now() + ttl, value });
  }

  return value;
}

/**
 * Fetch events with server-side pagination and simple when filter
 * when: 'all'|'upcoming'|'past' -- mapped to startDate range on server
 * Note: Named as getEventsSimple to co-exist with the advanced getEvents above.
 */
export const getEventsSimple = async ({ page = 1, limit = 10, when = 'all', search, status } = {}) => {
  try {
    const params = { page, limit }
    if (search) params.search = search
    if (status) params.status = status
    // Map when to simple query params expected by backend eventsQuerySchema
    if (when === 'upcoming') {
      params.startDateFrom = new Date().toISOString()
    } else if (when === 'past') {
      params.startDateTo = new Date().toISOString()
    }

    if (import.meta.env && import.meta.env.DEV) {
      // Debug the exact request target and parameters
      // Note: baseURL is applied by axios; the path below is relative to baseURL
      console.info('[eventsService] GET /events', {
        baseURL: api?.defaults?.baseURL,
        params
      })
    }

  const res = await api.get('/events', { params })

    if (import.meta.env && import.meta.env.DEV) {
      console.info('[eventsService] GET /events success', {
        count: Array.isArray(res?.data?.data) ? res.data.data.length : 0,
        pagination: res?.data?.pagination
      })
    }
    return { success: true, data: res.data.data, pagination: res.data.pagination }
  } catch (err) {
    if (import.meta.env && import.meta.env.DEV) {
      console.error('[eventsService] GET /events error', err)
    }
    return { success: false, error: err?.message || 'Failed to fetch events' }
  }
}

// Provide a named export for the simple variant to avoid duplicate default exports
export { getEventsSimple as getEventsByWhen };

/**
 * Fetch participants for a workshop (professor-only endpoint)
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} { success, data } where data may contain { workshop, participants, stats }
 */
export const getWorkshopParticipants = async (eventId) => {
  if (!eventId) return { success: false, error: 'eventId required' };
  return makeAPICall(
    () => eventsAPI.get(`/events/${eventId}/participants`),
    'Fetch workshop participants'
  );
};

// Default export with all methods (declared after helpers to avoid TDZ)

