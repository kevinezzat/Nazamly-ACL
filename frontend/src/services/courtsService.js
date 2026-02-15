// Courts API service with authentication
import api from '../utils/api';
import basketballImg from '../assets/basketball.webp';
import footballImg from '../assets/football court.jpg';
import tennisImg from '../assets/tennis court.jpeg';
import landingImg from '../assets/landing.png';

// helper: build an ISO string for today's date at HH:MM
function isoForToday(timeHHmm) {
  const [h, m] = String(timeHHmm || '').split(':').map(Number)
  const d = new Date()
  d.setHours(isNaN(h) ? 0 : h, isNaN(m) ? 0 : m, 0, 0)
  return d.toISOString()
}

// map backend court document to frontend card-friendly shape
function mapCourt(c) {
  // Build unique time-of-day templates from available slots
  const templates = []
  const seen = new Set()
  ;(c.timeSlots || []).forEach((slot) => {
    if (!slot?.isAvailable) return
    const key = `${slot.startTime}-${slot.endTime}`
    if (seen.has(key)) return
    seen.add(key)
    templates.push({
      startsAt: isoForToday(slot.startTime),
      endsAt: isoForToday(slot.endTime)
    })
  })

  // very light type->icon mapping (fallback to a generic one we already ship)
  let image = c.imageUrl;
  if (!image) {
      const type = (c.type || '').toLowerCase();
      if (type.includes('basketball')) image = basketballImg;
      else if (type.includes('football')) image = footballImg;
      else if (type.includes('tennis')) image = tennisImg;
      else image = landingImg;
  }

  return {
    id: c._id || c.id,
    type: c.type,
    name: c.name,
    location: c.location,
    imageUrl: image,
    availability: templates
  }
}

/**
 * Fetch courts list with authentication
 * @param {{type?:string,status?:string,date?:string,page?:number,limit?:number}} params
 */
export async function fetchCourts(params = {}) {
  try {
    const response = await api.get('/courts', { params });
    const data = response.data;
    const list = Array.isArray(data?.courts) ? data.courts.map(mapCourt) : [];
    return { success: true, data: list, pagination: data?.pagination, raw: data };
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) {
      return { success: false, message: err?.message || 'Authentication required', authError: true };
    }
    return { success: false, message: err?.message || 'Network error' };
  }
}

/**
 * Fetch one court by id with authentication
 */
export async function fetchCourtById(id) {
  try {
    const response = await api.get(`/courts/${id}`);
    const data = response.data;
    return { success: true, data: mapCourt(data?.court || data) };
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) {
      return { success: false, message: err?.message || 'Authentication required', authError: true };
    }
    return { success: false, message: err?.message || 'Court not found' };
  }
}

/**
 * Fetch available slots for a court within a date range with authentication
 */
export async function fetchCourtAvailableSlots(id, { startDate, endDate }) {
  try {
    const response = await api.get(`/courts/${id}/available-slots`, {
      params: { startDate, endDate }
    });
    const data = response.data;
    // convert backend slots to ISO intervals
    const items = (data?.availableSlots || []).map(s => ({
      startsAt: new Date(`${s.date}`).toISOString(),
      // If the available-slots endpoint returns the same shape as model (date, startTime, endTime), compute ISO start/end
      // fallback best-effort if startAt is not provided
      ...(s.startTime ? { startsAt: new Date(new Date(s.date).setHours(Number((s.startTime||'0:0').split(':')[0]||0), Number((s.startTime||'0:0').split(':')[1]||0), 0, 0)).toISOString() } : {}),
      ...(s.endTime ? { endsAt: new Date(new Date(s.date).setHours(Number((s.endTime||'0:0').split(':')[0]||0), Number((s.endTime||'0:0').split(':')[1]||0), 0, 0)).toISOString() } : {}),
    }));
    return { success: true, data: items };
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) {
      return { success: false, message: err?.message || 'Authentication required', authError: true };
    }
    return { success: false, message: err?.message || 'Failed to fetch slots' };
  }
}

/**
 * Fetch slots for a specific date
 * GET /api/courts/:courtId/available-slots?date={YYYY-MM-DD}
 */
export async function fetchCourtSlots(courtId, date) {
  try {
    const response = await api.get(`/courts/${courtId}/available-slots`, {
      params: { date }
    });
    return { success: true, data: response.data };
  } catch (err) {
    return { 
      success: false, 
      message: err.response?.data?.message || err.message || 'Failed to fetch slots' 
    };
  }
}

/**
 * Reserve a court slot
 * POST /api/courts/:courtId/reserve
 * Body: { date, startTime }
 */
export async function reserveCourt(courtId, date, startTime) {
  try {
    const response = await api.post(`/courts/${courtId}/reserve`, {
      date,
      startTime
    });
    return { success: true, data: response.data };
  } catch (err) {
    return { 
      success: false, 
      message: err.response?.data?.message || err.message || 'Failed to reserve court' 
    };
  }
}
