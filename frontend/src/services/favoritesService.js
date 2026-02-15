import api from '../utils/api'

const LOCAL_KEY = 'nazamly_local_favorites_v1'

function readLocalMap() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {}
    const raw = window.localStorage.getItem(LOCAL_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function writeLocalMap(map) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(map))
  } catch {
    // ignore
  }
}

function makeLocalFavorite(eventId, eventData = null) {
  const now = new Date().toISOString()
  return {
    _id: `local_${eventId}`,
    eventId,
    event: eventData ? { ...eventData, _id: eventData._id || eventData.id || eventId } : { _id: eventId },
    createdAt: now,
    fromLocal: true
  }
}

// Fetch current user's favorites
// Returns standardized shape: { success, items, pagination, message }
export async function getMyFavorites({ page = 1, limit = 6 } = {}) {
  try {
    const params = { page, limit }
    const res = await api.get('/favorites', { params })
    const data = res?.data || {}
    return {
      success: true,
      items: Array.isArray(data.data) ? data.data : [],
      pagination: data.pagination || { page, limit, total: Array.isArray(data.data) ? data.data.length : 0 },
      message: data.message || 'OK'
    }
  } catch (err) {
    const statusCode = err?.response?.status
    // if auth problem, surface notReady so UI can show login/permission message
    if ([401, 403].includes(statusCode)) {
      return {
        success: false,
        notReady: true,
        status: statusCode,
        message: 'Favorites API not ready or authentication required.'
      }
    }
    // Otherwise, fallback to client-side stored favorites (e.g., API missing/404 or network error)
    const map = readLocalMap()
    const items = Object.values(map)
    return {
      success: true,
      items,
      pagination: { page, limit, total: items.length },
      message: 'Loaded favorites from local fallback'
    }
  }
}

// Map favorite object (with populated event) to event-like object for EventCard
export function favoriteToEvent(fav) {
  if (!fav) return null
  const ev = fav.event || {}
  return {
    id: ev._id || ev.id || fav.eventId || fav._id,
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
    professorName: ev.professorName,
    creator: ev.creator,
    __favorite: fav
  }
}

export async function addFavorite(eventId, eventData = null) {
  if (!eventId) return { success: false, message: 'eventId required' }
  try {
    const res = await api.post(`/favorites/${eventId}`)
    const body = res?.data || {}
    return { success: true, favorite: body.favorite || null, message: body.message || 'Added to favorites' }
  } catch (err) {
    const statusCode = err?.response?.status
    if ([401, 403].includes(statusCode)) {
      return { success: false, notReady: true, status: statusCode, message: 'Favorites API not ready or authentication required.' }
    }
    // fallback to local store on 404/network/etc
    const map = readLocalMap()
    const fav = makeLocalFavorite(eventId, eventData)
    map[eventId] = fav
    writeLocalMap(map)
    return { success: true, favorite: fav, message: 'Added to local favorites (offline fallback)' }
  }
}

export async function removeFavorite(eventId) {
  if (!eventId) return { success: false, message: 'eventId required' }
  try {
    const res = await api.delete(`/favorites/${eventId}`)
    const body = res?.data || {}
    return { success: true, message: body.message || 'Removed from favorites' }
  } catch (err) {
    const statusCode = err?.response?.status
    if ([401, 403].includes(statusCode)) {
      return { success: false, notReady: true, status: statusCode, message: 'Favorites API not ready or authentication required.' }
    }
    // fallback removal from local store
    const map = readLocalMap()
    if (map && map[eventId]) {
      delete map[eventId]
      writeLocalMap(map)
    }
    return { success: true, message: 'Removed from local favorites (offline fallback)' }
  }
}

export async function checkFavorite(eventId) {
  if (!eventId) return { success: false, message: 'eventId required' }
  try {
    const res = await api.get(`/favorites/${eventId}/check`)
    return { success: true, isFavorite: !!res?.data?.isFavorite, favorite: res?.data?.favorite || null }
  } catch (err) {
    const statusCode = err?.response?.status
    if ([401, 403].includes(statusCode)) {
      return { success: false, notReady: true, status: statusCode, message: 'Favorites check API not ready or auth required.' }
    }
    // check local map
    const map = readLocalMap()
    const fav = map[eventId] || null
    return { success: true, isFavorite: !!fav, favorite: fav }
  }
}

export default { getMyFavorites, favoriteToEvent, addFavorite, removeFavorite }
