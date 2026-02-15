import api from '../utils/api'

// Calculate participation fee for booth/bazaar
export const calculateParticipationFee = async (applicationId) => {
  try {
    const resp = await api.get(`/vendor/applications/${applicationId}/fee`)
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to calculate fee'
    }
  }
}

// Create Stripe payment intent for application
export const createPaymentIntent = async (applicationId) => {
  try {
    const resp = await api.post(`/vendor/applications/${applicationId}/payment-intent`)
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to create payment intent'
    }
  }
}

// Finalize Stripe payment for application
export const finalizePayment = async (applicationId, paymentIntentId) => {
  try {
    const resp = await api.post(`/vendor/applications/${applicationId}/finalize-payment`, {
      paymentIntentId
    })
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to finalize payment'
    }
  }
}

// Test payment confirmation (development only)
export const confirmTestPayment = async (applicationId, paymentIntentId) => {
  try {
    const resp = await api.post(`/vendor/applications/${applicationId}/test-confirm-payment`, {
      paymentIntentId
    })
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to confirm test payment'
    }
  }
}

// Get payment status and details
export const getPaymentStatus = async (applicationId) => {
  try {
    const resp = await api.get(`/vendor/applications/${applicationId}/payment`)
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to get payment status'
    }
  }
}

// Request email receipt for existing payment
export const requestEmailReceipt = async (applicationId) => {
  try {
    const resp = await api.post(`/vendor/applications/${applicationId}/payment/receipt`)
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to send email receipt'
    }
  }
}

// Download payment receipt PDF
export const downloadReceipt = async (applicationId) => {
  try {
    const resp = await api.get(`/vendor/applications/${applicationId}/payment/receipt/download`, {
      responseType: 'blob'
    })
    
    // Create blob URL and trigger download
    const blob = new Blob([resp.data], { type: 'application/pdf' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `payment-receipt-${applicationId}.pdf`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    
    return {
      success: true,
      data: { message: 'Receipt downloaded successfully' }
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to download receipt'
    }
  }
}

export default {
  calculateParticipationFee,
  createPaymentIntent,
  finalizePayment,
  confirmTestPayment,
  getPaymentStatus,
  requestEmailReceipt,
  downloadReceipt
}