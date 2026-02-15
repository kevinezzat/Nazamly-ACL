import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

// Create axios instance with credentials
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
})

/**
 * Get all ushering forms
 * @param {Object} params - Query parameters (event, status, upcoming)
 * @returns {Promise} Response with ushering forms data
 */
export const getUsheringForms = async (params = {}) => {
  try {
    console.log('Calling API with params:', params)
    const response = await api.get('/ushering', { params })
    console.log('API response:', response)
    return {
      success: true,
      data: response.data.data,
      total: response.data.total,
      message: response.data.message
    }
  } catch (error) {
    console.error('Error fetching ushering forms:', error)
    console.error('Error response:', error.response)
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch ushering forms',
      error: error.response?.data?.error
    }
  }
}

/**
 * Get ushering form details
 * @param {String} formId - Ushering form ID
 * @returns {Promise} Response with form details
 */
export const getUsheringFormDetails = async (formId) => {
  try {
    const response = await api.get(`/ushering/${formId}`)
    return {
      success: true,
      data: response.data.data,
      message: response.data.message
    }
  } catch (error) {
    console.error('Error fetching ushering form details:', error)
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch ushering form details',
      error: error.response?.data?.error
    }
  }
}

/**
 * Create a new ushering form
 * @param {Object} formData - Ushering form data
 * @returns {Promise} Response with created form
 */
export const createUsheringForm = async (formData) => {
  try {
    const response = await api.post('/ushering', formData)
    return {
      success: true,
      data: response.data.data,
      message: response.data.message
    }
  } catch (error) {
    console.error('Error creating ushering form:', error)
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to create ushering form',
      error: error.response?.data?.error || error.response?.data?.errors
    }
  }
}

/**
 * Toggle signup status for an ushering form
 * @param {String} formId - Ushering form ID
 * @param {Boolean} isSignupOpen - New signup status
 * @returns {Promise} Response with updated form
 */
export const toggleUsheringSignup = async (formId, isSignupOpen) => {
  try {
    const response = await api.patch(`/ushering/${formId}/toggle-signup`, { isSignupOpen })
    return {
      success: true,
      data: response.data.data,
      message: response.data.message
    }
  } catch (error) {
    console.error('Error toggling ushering signup:', error)
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to toggle signup status',
      error: error.response?.data?.error
    }
  }
}

/**
 * Delete an ushering form (EventOffice only)
 * @param {String} formId - Ushering form ID
 * @returns {Promise} Response indicating deletion status
 */
export const deleteUsheringForm = async (formId) => {
  try {
    const response = await api.delete(`/ushering/${formId}`)
    return {
      success: true,
      data: response.data?.data,
      message: response.data?.message || 'Ushering form deleted'
    }
  } catch (error) {
    console.error('Error deleting ushering form:', error)
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to delete ushering form',
      error: error.response?.data?.error
    }
  }
}

/**
 * Apply for an ushering position (Student only)
 * @param {String} formId - Ushering form ID
 * @param {Object} applicationData - Application data
 * @returns {Promise} Response with created application
 */
export const applyForUshering = async (formId, applicationData) => {
  try {
    const response = await api.post(`/ushering/${formId}/apply`, applicationData)
    return {
      success: true,
      data: response.data.data,
      message: response.data.message,
      capacityReached: response.data.capacityReached
    }
  } catch (error) {
    console.error('Error applying for ushering:', error)
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to submit application',
      error: error.response?.data?.error || error.response?.data?.errors
    }
  }
}

/**
 * Cancel ushering application (Student only)
 * @param {String} formId - Ushering form ID
 * @returns {Promise} Response with cancelled application
 */
export const cancelUsheringApplication = async (formId) => {
  try {
    const response = await api.delete(`/ushering/${formId}/application`)
    return {
      success: true,
      data: response.data.data,
      message: response.data.message
    }
  } catch (error) {
    console.error('Error cancelling ushering application:', error)
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to cancel application',
      error: error.response?.data?.error
    }
  }
}

/**
 * Get applications for an ushering form (EventOffice only)
 * @param {String} formId - Ushering form ID
 * @param {Object} params - Query parameters (page, limit, team, status)
 * @returns {Promise} Response with applications data
 */
export const getUsheringApplications = async (formId, params = {}) => {
  try {
    const response = await api.get(`/ushering/${formId}/applications`, { params })
    return {
      success: true,
      data: response.data.data,
      pagination: response.data.pagination,
      message: response.data.message
    }
  } catch (error) {
    console.error('Error fetching ushering applications:', error)
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch applications',
      error: error.response?.data?.error
    }
  }
}

export default {
  getUsheringForms,
  getUsheringFormDetails,
  createUsheringForm,
  toggleUsheringSignup,
  deleteUsheringForm,
  applyForUshering,
  cancelUsheringApplication,
  getUsheringApplications
}
