import api from '../utils/api'

// Apply to GUC loyalty program
export const applyToLoyaltyProgram = async (applicationData) => {
  try {
    // Map frontend form data to backend expected format
    const backendData = {
      discountRate: parseFloat(applicationData.discountRate),
      promoCode: applicationData.promoCode.toUpperCase().trim(),
      termsAndConditions: applicationData.termsAccepted 
        ? `I agree to the GUC Loyalty Program Terms and Conditions. Business Type: ${applicationData.businessType || 'Not specified'}. Expected Volume: ${applicationData.expectedVolume || 'Not specified'}. Business Description: ${applicationData.businessDescription || 'Not provided'}. Marketing Consent: ${applicationData.marketingConsent ? 'Yes' : 'No'}.`
        : 'Terms not accepted'
    }
    
    console.log('Sending to backend:', backendData)
    console.log('Original application data:', applicationData)
    
    const resp = await api.post('/vendor/loyalty-program/apply', backendData)
    return {
      success: true,
      data: resp.data.data || resp.data,
      message: resp.data.message
    }
  } catch (error) {
    console.error('Loyalty program application error:', error.response?.data)
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to submit loyalty program application',
      errors: error?.response?.data?.errors || []
    }
  }
}

// Get vendor's loyalty program status
export const getLoyaltyProgramStatus = async () => {
  try {
    const resp = await api.get('/vendor/loyalty-program/applications')
    const loyaltyData = resp.data.data || resp.data
    
    // Backend returns a single participation object or null, not an array
    if (loyaltyData) {
      return {
        success: true,
        data: {
          status: 'approved', // Backend auto-approves
          application: {
            discountRate: loyaltyData.discountRate,
            promoCode: loyaltyData.promoCode,
            termsAccepted: loyaltyData.termsAndConditions
          },
          submittedAt: loyaltyData.createdAt,
          approvedAt: loyaltyData.createdAt,
          vendor: loyaltyData.vendor
        },
        message: resp.data.message
      }
    } else {
      return {
        success: true,
        data: null,
        message: 'No active loyalty program participation'
      }
    }
  } catch (error) {
    // 404 means no participation exists
    if (error?.response?.status === 404) {
      return {
        success: true,
        data: null,
        message: 'No active loyalty program participation'
      }
    }
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to fetch loyalty program status'
    }
  }
}

// Update loyalty program application
export const updateLoyaltyProgram = async (applicationData) => {
  try {
    const resp = await api.put('/vendor/loyalty-program', applicationData)
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to update loyalty program'
    }
  }
}

// Get loyalty program statistics
export const getLoyaltyProgramStats = async () => {
  try {
    const resp = await api.get('/vendor/loyalty-program/stats')
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to fetch loyalty program statistics'
    }
  }
}

// Get loyalty program guidelines and requirements
export const getLoyaltyProgramGuidelines = async () => {
  try {
    // Return mock guidelines for now
    return {
      success: true,
      data: {
        eligibility: ['Active vendor for 3+ months', 'Rating above 4.0', 'Policy compliance'],
        benefits: ['Featured placement', 'Promotion opportunities', 'Customer analytics', 'Priority support'],
        requirements: ['Maintain 5-50% discount', 'Honor promotional offers', 'Excellent service', 'Monthly reports']
      }
    }
    
    // Uncomment when backend is ready:
    // const resp = await api.get('/vendor/loyalty-program/guidelines')
    // return {
    //   success: true,
    //   data: resp.data
    // }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to fetch loyalty program guidelines'
    }
  }
}

// Cancel loyalty program participation or application
export const cancelLoyaltyProgram = async () => {
  try {
    const resp = await api.delete('/vendor/loyalty-program/cancel')
    return {
      success: true,
      data: resp.data.data || resp.data,
      message: resp.data.message
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to cancel loyalty program'
    }
  }
}

export default {
  applyToLoyaltyProgram,
  getLoyaltyProgramStatus,
  updateLoyaltyProgram,
  getLoyaltyProgramStats,
  getLoyaltyProgramGuidelines,
  cancelLoyaltyProgram
}