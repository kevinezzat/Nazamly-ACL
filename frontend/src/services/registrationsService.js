import api from '../utils/api'

// Fetch current user's registrations (registered events)
// Returns standardized shape: { success, items, pagination, message }
// Stop-if-not-ready semantics: if 401/403/404 -> success:false with specific message and no fallback data.
export async function getMyRegistrations({ page = 1, limit = 6, status } = {}) {
  try {
    const params = { page, limit }
    if (status) params.status = status

    const res = await api.get('/registrations/my-registrations', { params })
    const data = res?.data || {}
    return {
      success: true,
      items: Array.isArray(data.data) ? data.data : [],
      pagination: data.pagination || { page, limit, total: Array.isArray(data.data) ? data.data.length : 0 },
      message: data.message || 'OK'
    }
  } catch (err) {
    const statusCode = err?.response?.status
    if ([401,403,404].includes(statusCode)) {
      return {
        success: false,
        notReady: true,
        status: statusCode,
        message: 'Registered events API not ready or authentication required.'
      }
    }
    return { success: false, message: err?.message || 'Failed to load registrations' }
  }
}

// Helper to map registration objects (with embedded event) to event-like objects for EventCard
export function registrationToEvent(reg) {
  if (!reg) return null
  const ev = reg.event || {}
  return {
    // Prefer event fields; fallback to registration meta if needed
    id: ev._id || ev.id || reg.eventId || reg._id,
    _id: ev._id || ev.id,
    name: ev.name,
    title: ev.name,
    type: ev.type,
    location: ev.location,
    startDate: ev.startDate,
    endDate: ev.endDate,
    price: ev.price,
    capacity: ev.capacity,
    registrationDeadline: ev.registrationDeadline,
    budget: ev.budget,
  fundingSource: ev.fundingSource,
    professorName: ev.professorName,
    creator: ev.creator, // for professor fallback display in cards
    heroImage: ev.heroImage,
    imageUrl: ev.imageUrl || ev.image || (ev.heroImage && ev.heroImage.url) || (typeof ev.heroImage === 'string' ? ev.heroImage : null),
    description: ev.description,
    isFavorite: ev.isFavorite,
    __favorite: ev.__favorite,
    // Preserve original registration for future actions
    __registration: reg
  }
}

// Create (register) for an event
// payload: { firstName, lastName, email, universityId }
export async function createRegistration(eventId, data) {
  if (!eventId) return { success: false, message: 'eventId required' }
  try {
    const res = await api.post(`/registrations/${eventId}`, data)
    const body = res?.data || {}
    return { success: true, registration: body.registration, message: body.message || 'Registered' }
  } catch (err) {
    const statusCode = err?.response?.status
    if ([401,403,404].includes(statusCode)) {
      return { success: false, notReady: true, status: statusCode, message: 'Registration API not ready or authentication required.' }
    }
    if (statusCode === 400 || statusCode === 409) {
      return { success: false, message: err?.response?.data?.message || 'Already registered or invalid input', conflict: statusCode === 409 }
    }
    return { success: false, message: err?.message || 'Failed to register' }
  }
}

// Check registration status for an event
export async function checkRegistration(eventId) {
  if (!eventId) return { success: false, message: 'eventId required' }
  try {
    const res = await api.get(`/registrations/${eventId}/check`)
    return { success: true, isRegistered: !!res?.data?.isRegistered, registration: res?.data?.registration || null }
  } catch (err) {
    const statusCode = err?.response?.status
    if ([401,403,404].includes(statusCode)) {
      return { success: false, notReady: true, status: statusCode, message: 'Registration check API not ready or auth required.' }
    }
    return { success: false, message: err?.message || 'Failed to check registration' }
  }
}

// Rate an event for a registration
// payload: { rating: number (1..5), review?: string }
export async function rateEvent(eventId, payload = {}) {
  if (!eventId) return { success: false, message: 'eventId required' }
  const { rating, review } = payload || {}
  if (!rating || typeof rating !== 'number' || rating < 1 || rating > 5) {
    return { success: false, message: 'rating must be a number between 1 and 5' }
  }

  try {
    const res = await api.post(`/registrations/${eventId}/rate`, { rating, review })
    const body = res?.data || {}
    return { success: true, rating: body.rating ?? rating, message: body.message || 'Rating saved' }
  } catch (err) {
    const statusCode = err?.response?.status
    if ([401,403].includes(statusCode)) {
      return { success: false, notReady: true, status: statusCode, message: 'Authentication required to rate.' }
    }
    return { success: false, message: err?.response?.data?.message || err?.message || 'Failed to save rating' }
  }
}

// Add a comment/review for an event registration
// payload: { comment: string }
export async function commentEvent(eventId, payload = {}) {
  if (!eventId) return { success: false, message: 'eventId required' }
  const { comment } = payload || {}
  if (!comment || typeof comment !== 'string' || !comment.trim()) {
    return { success: false, message: 'comment is required' }
  }

  try {
    // backend exposes comments under /api/comments/event/:eventId
    const res = await api.post(`/comments/event/${eventId}`, { comment })
    const body = res?.data || {}
    return { success: true, comment: body.comment ?? comment, message: body.message || 'Comment saved' }
  } catch (err) {
    const statusCode = err?.response?.status
    if ([401,403].includes(statusCode)) {
      return { success: false, notReady: true, status: statusCode, message: 'Authentication required to comment.' }
    }
    return { success: false, message: err?.response?.data?.message || err?.message || 'Failed to save comment' }
  }
}

// Fetch ratings for an event (paginated)
export async function getRatings(eventId, { page = 1, limit = 20 } = {}) {
  if (!eventId) return { success: false, message: 'eventId required' }
  try {
    const res = await api.get(`/registrations/${eventId}/ratings`, { params: { page, limit } })
    const data = res?.data || {}
    return { success: true, items: Array.isArray(data.data) ? data.data : [], pagination: data.pagination || null, message: data.message || 'OK' }
  } catch (err) {
    return { success: false, message: err?.response?.data?.message || err?.message || 'Failed to fetch ratings' }
  }
}

// Fetch comments for an event (paginated)
export async function getComments(eventId, { page = 1, limit = 20 } = {}) {
  if (!eventId) return { success: false, message: 'eventId required' }
  try {
    const res = await api.get(`/comments/event/${eventId}`, { params: { page, limit } })
    const data = res?.data || {}
    return { success: true, items: Array.isArray(data.comments) ? data.comments : Array.isArray(data.data) ? data.data : [], pagination: data.pagination || null, message: data.message || 'OK' }
  } catch (err) {
    return { success: false, message: err?.response?.data?.message || err?.message || 'Failed to fetch comments' }
  }
}

// Admin: delete any inappropriate comment
// Calls backend: DELETE /api/comments/admin/:commentId
export async function deleteCommentAdmin(commentId) {
  if (!commentId) return { success: false, message: 'commentId required' }
  try {
    const res = await api.delete(`/comments/admin/${commentId}`)
    const data = res?.data || {}
    return { success: true, message: data.message || 'Comment deleted' }
  } catch (err) {
    const statusCode = err?.response?.status
    if ([401,403].includes(statusCode)) {
      return { success: false, notReady: true, status: statusCode, message: 'Admin authorization required.' }
    }
    return { success: false, message: err?.response?.data?.message || err?.message || 'Failed to delete comment' }
  }
}

// Create Stripe Payment Intent
export async function createStripeIntent(eventId) {
  try {
    const res = await api.post(`/payments/stripe/intent/${eventId}`)
    return {
      success: true,
      clientSecret: res.data.clientSecret,
      paymentIntentId: res.data.paymentIntentId,
      amount: res.data.amount,
      currency: res.data.currency
    }
  } catch (err) {
    return { success: false, message: err?.response?.data?.message || 'Failed to initialize payment' }
  }
}

// Finalize Stripe Registration
export async function finalizeStripeRegistration(paymentIntentId) {
  try {
    const res = await api.post('/payments/stripe/finalize', { paymentIntentId })
    return { success: true, registration: res.data.registration, message: res.data.message }
  } catch (err) {
    return { success: false, message: err?.response?.data?.message || 'Failed to finalize registration' }
  }
}

// Cancel registration
export async function cancelRegistration(eventId) {
  if (!eventId) return { success: false, message: 'eventId required' }
  try {
    const res = await api.delete(`/registrations/${eventId}`)
    return { success: true, message: res.data.message, registration: res.data.registration }
  } catch (err) {
    // Handle error from interceptor (err is data object) or raw axios error
    const msg = err?.message || err?.response?.data?.message || 'Failed to cancel registration'
    return { success: false, message: msg }
  }
}

export default { getMyRegistrations, registrationToEvent, createRegistration, checkRegistration, rateEvent, commentEvent, getRatings, getComments, deleteCommentAdmin, createStripeIntent, finalizeStripeRegistration, cancelRegistration }
