import api from '../utils/api'

export async function getLoyaltyPartners({ page = 1, limit = 20, q = '' } = {}) {
  try {
    const params = new URLSearchParams()
    params.append('page', String(page))
    params.append('limit', String(limit))
    if (q) params.append('q', q)

    const normalizeItems = (d) => {
      if (!d) return []
      if (Array.isArray(d.data)) return d.data
      if (Array.isArray(d.partners)) return d.partners
      if (Array.isArray(d)) return d
      if (Array.isArray(d.items)) return d.items
      return []
    }

    const extractPagination = (d) => {
      if (!d) return null
      return d.pagination ?? d.meta ?? null
    }

    // Primary (public) endpoint
    const res = await api.get(`/loyalty/partners?${params.toString()}`)
    const data = res?.data ?? {}
    let items = normalizeItems(data)
    let pagination = extractPagination(data)
    let message = data?.message || ''

    // Fallback: vendor partners endpoint (authenticated) if primary returned no items
    if (!items.length) {
      try {
        const fallbackRes = await api.get(`/vendor/loyalty-program/partners?${params.toString()}`)
        const fallbackData = fallbackRes?.data ?? {}
        const fallbackItems = normalizeItems(fallbackData)
        const fallbackPagination = extractPagination(fallbackData)
        const fallbackMessage = fallbackData?.message || ''

        if (fallbackItems.length) {
          items = fallbackItems
          pagination = pagination || fallbackPagination
          message = message || fallbackMessage
        } else {
          pagination = pagination || fallbackPagination
          message = message || fallbackMessage
        }
      } catch (fallbackErr) {
        // ignore fallback error - keep primary result
        message = message || (fallbackErr?.message || '')
      }
    }

    const finalPagination = pagination || { page, limit, total: items.length }
    return { success: true, items, pagination: finalPagination, message: message || 'OK' }
  } catch (err) {
    return { success: false, message: err?.message || 'Failed to load loyalty partners' }
  }
}

export default { getLoyaltyPartners }
