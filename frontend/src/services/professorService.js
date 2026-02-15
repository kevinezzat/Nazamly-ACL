import api from '../utils/api'

// Map UI form shape -> backend workshop payload shape
function toBackendWorkshopPayload(ui) {
  // UI may provide either UI names or backend names; normalize
  const name = ui.name || ui.title || ''
  const description = ui.description || ''
  const location = ui.location || '' // Must be 'GUC Cairo' or 'GUC Berlin'
  const startDate = ui.startDate || ui.startsAt || ''
  const endDate = ui.endDate || ui.endsAt || ''
  const agenda = ui.agenda || ui.fullAgenda || ''
  const faculty = ui.faculty || ui.facultyResponsible || ''
  // Backend expects a single string; join array or pass as-is
  const professorName = typeof ui.professorName === 'string'
    ? ui.professorName
    : Array.isArray(ui.participatingProfessors)
      ? ui.participatingProfessors.join(', ')
      : (ui.participatingProfessors || '')
  const budget = typeof ui.budget === 'number' ? ui.budget : Number(ui.budget)
  const price = typeof ui.price === 'number' ? ui.price : Number(ui.price || 0)
  const fundingSource = ui.fundingSource || '' // 'GUC' or 'External'
  const extraResources = ui.extraResources || ui.requirements || ''
  const capacity = typeof ui.capacity === 'number' ? ui.capacity : Number(ui.capacity)
  const registrationDeadline = ui.registrationDeadline || ''

  return {
    name,
    description,
    location,
    startDate,
    endDate,
    agenda,
    faculty,
    professorName,
    budget,
    price,
    fundingSource,
    extraResources,
    capacity,
    registrationDeadline,
  }
}

// Map backend event -> UI shape compatibility (keeps old fields for components)
function toUiWorkshop(event) {
  if (!event) return event
  return {
    // keep original
    ...event,
    id: event.id || event._id,
    title: event.title || event.name,
    name: event.name || event.title,
    startsAt: event.startsAt || event.startDate,
    endsAt: event.endsAt || event.endDate,
    fullAgenda: event.fullAgenda || event.agenda,
    facultyResponsible: event.facultyResponsible || event.faculty,
    participatingProfessors: event.participatingProfessors || (event.professorName ? String(event.professorName).split(',').map(s => s.trim()).filter(Boolean) : []),
    requirements: event.requirements || event.extraResources || '',
    restrictedTo: Array.isArray(event.restrictedTo) ? event.restrictedTo.slice() : (event.restrictedTo ? [event.restrictedTo] : [])
  }
}

/**
 * Fetch workshops for the authenticated professor
 * Backend relies on auth cookie; no professorId needed.
 */
export async function fetchWorkshopsForProfessor() {
  const res = await api.get('/events/my-workshops')
  // API returns { workshops: [...] }
  const list = Array.isArray(res.data?.workshops) ? res.data.workshops : []
  return list.map(toUiWorkshop)
}

/**
 * Create a new workshop as Professor
 */
export async function createWorkshop(uiWorkshop) {
  const payload = toBackendWorkshopPayload(uiWorkshop)
  // Add type field for unified event creation endpoint
  payload.type = 'Workshop'
  const res = await api.post('/events', payload)
  return toUiWorkshop(res.data?.event)
}

/**
 * Update an existing workshop (only allowed by EventOffice or creator professor, and only before start)
 */
export async function updateWorkshop(eventId, uiWorkshop) {
  const payload = toBackendWorkshopPayload(uiWorkshop)
  const res = await api.put(`/events/${eventId}`, payload)
  return toUiWorkshop(res.data?.event)
}

/**
 * Delete an event (only Admin/EventOffice). Professors are not authorized.
 */
export async function deleteEvent(eventId) {
  const res = await api.delete(`/events/${eventId}`)
  return res.data
}

/**
 * Fetch participants for a specific workshop
 */
export async function fetchWorkshopParticipants(eventId) {
  const res = await api.get(`/events/${eventId}/participants`)
  return res.data
}

/**
 * Mark attendance and issue certificate for a user
 */
export async function markAttendanceAndIssueCertificate(eventId, userId) {
  const res = await api.post(`/events/${eventId}/mark-attendance-certificate`, { userId })
  return res.data
}

export default {
  fetchWorkshopsForProfessor,
  createWorkshop,
  updateWorkshop,
  deleteEvent,
  fetchWorkshopParticipants,
  markAttendanceAndIssueCertificate,
}
