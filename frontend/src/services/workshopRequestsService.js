import api from '../utils/api'

// Normalize backend workshop request to UI shape expected by workshopReq.jsx
function toUiRequest(r) {
  if (!r) return r
  return {
    ...r,
    id: r.id || r._id,
    name: r.name || r.title || r.shortDescription || '',
    shortDescription: r.shortDescription || r.description || '',
    fullAgenda: r.fullAgenda || r.agenda || r.details || '',
    faculty: r.faculty || r.facultyResponsible || r.department || '',
    professors: r.professors || r.participatingProfessors || (r.professorName ? String(r.professorName).split(',').map(s=>s.trim()).filter(Boolean) : []),
    requiredBudget: r.requiredBudget || r.budget || r.estimatedBudget || 0,
    fundingSource: r.fundingSource || r.funding || 'GUC',
    extraResources: r.extraResources || r.requirements || '',
    capacity: r.capacity || r.maxParticipants || 0,
    registrationDeadline: r.registrationDeadline || r.registrationDeadlineAt || r.registration_deadline || null,
    // Normalize status to lowercase so frontend comparisons (e.g. 'pending') work
    status: String(r.status || 'pending').toLowerCase(),
    editReason: r.editReason || r.edit_reason || undefined,
  }
}

/**
 * Fetch workshop requests for EventOffice (admin-like role)
 * Backend endpoint: GET /events/workshops
 */
export async function getWorkshopRequests(params = {}) {
  try {
    const query = {}
    if (params.status) query.status = params.status
    if (params.search) query.search = params.search
    // Support pagination params (page & limit) and editRequested flag
    // Map camelCase editRequested -> backend expected edit_requested
    if (typeof params.limit !== 'undefined' && params.limit !== null) query.limit = params.limit
    if (typeof params.page !== 'undefined' && params.page !== null) query.page = params.page
    if (typeof params.editRequested !== 'undefined' && params.editRequested !== null) query.edit_requested = params.editRequested

    // Debug: log the final requested URL/query so the browser console and network can be inspected
    try {
      const qs = new URLSearchParams(query).toString()
      console.log(`[workshopRequestsService] GET /events/workshops${qs ? '?' + qs : ''}`)
    } catch (e) {
      // URLSearchParams can throw on non-string values; ignore logging in that case
    }

    const res = await api.get('/events/workshops', { params: query })

    // Backend getAllWorkshopsHandler normally returns { workshops: [...], pagination }
    const list = Array.isArray(res.data?.workshops)
      ? res.data.workshops
      : Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
          ? res.data
          : []

    return { success: true, data: list.map(toUiRequest), pagination: res.data?.pagination || res.data?.meta || null }
  } catch (error) {
    console.error('Error fetching workshop requests:', error)
    return { success: false, error: error?.message || 'Failed to fetch workshop requests' }
  }
}

/**
 * Update workshop status (Unified endpoint)
 * @param {string} workshopId - Workshop ID
 * @param {string} status - Status action: 'published', 'rejected', or 'edits_requested'
 * @param {string} comment - Optional comment (required for rejected and edits_requested)
 */
export async function updateWorkshopStatus(workshopId, status, comment = null) {
  try {
    const body = { status };
    if (comment) {
      body.comment = comment;
    }
    const res = await api.patch(`/events/workshops/${workshopId}/status`, body);
    return { success: true, data: res.data };
  } catch (error) {
    console.error('Error updating workshop status:', error);
    return { success: false, error: error?.message || 'Failed to update workshop status' };
  }
}

// Approve a workshop request (admin action)
// Note: backend exposes publish/reject/request-edits under /events routes (EventOffice only)
export async function approveWorkshopRequest(requestId) {
  // Approve action is represented by publishing in backend
  return updateWorkshopStatus(requestId, 'published');
}

// Reject a workshop request (admin action) - DEPRECATED, use updateWorkshopStatus
export async function rejectWorkshopRequest(requestId, reason) {
  return updateWorkshopStatus(requestId, 'rejected', reason);
}

// Publish an accepted workshop (move to Published state) - DEPRECATED, use updateWorkshopStatus
export async function publishWorkshop(requestId) {
  return updateWorkshopStatus(requestId, 'published');
}

// Request edit for a workshop (admin or event office action) - DEPRECATED, use updateWorkshopStatus
export async function requestEdit(requestId, reason) {
  return updateWorkshopStatus(requestId, 'edits_requested', reason);
}

export default {
  getWorkshopRequests,
  updateWorkshopStatus,
  approveWorkshopRequest,
  rejectWorkshopRequest,
  publishWorkshop,
  requestEdit,
}
