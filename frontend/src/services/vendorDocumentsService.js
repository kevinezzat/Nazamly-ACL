import api from '../utils/api'

// Fetch vendor documents (Admin/EventOffice only)
export const getVendorDocumentsForReview = async (vendorId) => {
  if (!vendorId) return { success: false, error: 'Missing vendorId' }
  try {
    const resp = await api.get(`/vendor/${vendorId}/documents`)
    return { success: true, data: resp.data.data }
  } catch (err) {
    return { success: false, error: err?.response?.data?.message || err?.message || 'Failed to fetch vendor documents' }
  }
}

export default { getVendorDocumentsForReview }
