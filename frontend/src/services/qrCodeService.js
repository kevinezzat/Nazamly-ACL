import api from '../utils/api'

// Generate QR codes for all attendees of a vendor's approved application
export const generateAttendeeQRCodes = async (applicationId) => {
  try {
    const resp = await api.post(`/vendor/applications/${applicationId}/qr-codes`)
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to generate QR codes'
    }
  }
}

// Get QR codes for a specific application
export const getAttendeeQRCodes = async (applicationId) => {
  try {
    const resp = await api.get(`/vendor/applications/${applicationId}/qr-codes`)
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to fetch QR codes'
    }
  }
}

// Send QR codes via email to vendor
export const emailAttendeeQRCodes = async (applicationId, emailOptions = {}) => {
  try {
    const resp = await api.post(`/vendor/applications/${applicationId}/qr-codes/email`, {
      includeInstructions: emailOptions.includeInstructions || true,
      customMessage: emailOptions.customMessage || '',
      recipientEmail: emailOptions.recipientEmail || ''
    })
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to send QR codes via email'
    }
  }
}

// Download QR codes as ZIP file
export const downloadQRCodesZip = async (applicationId) => {
  try {
    const resp = await api.get(`/vendor/applications/${applicationId}/qr-codes/download`, {
      responseType: 'blob'
    })
    
    // Create blob URL and trigger download
    const blob = new Blob([resp.data], { type: 'application/zip' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `attendee-qr-codes-${applicationId}.zip`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    
    return {
      success: true,
      data: { message: 'QR codes downloaded successfully' }
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to download QR codes'
    }
  }
}

// Get visitor statistics for an application
export const getVisitorStats = async (applicationId) => {
  try {
    const resp = await api.get(`/vendor/applications/${applicationId}/visitor-stats`)
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to fetch visitor statistics'
    }
  }
}

// Scan QR code to mark attendee as present
export const scanAttendeeQRCode = async (qrCodeData) => {
  try {
    const resp = await api.post('/vendor/scan-qr', { qrCodeData })
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to process QR code scan'
    }
  }
}

export default {
  generateAttendeeQRCodes,
  getAttendeeQRCodes,
  emailAttendeeQRCodes,
  downloadQRCodesZip,
  getVisitorStats,
  scanAttendeeQRCode
}