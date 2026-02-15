import api from './api'

/**
 * Test API connectivity and admin endpoints
 */
export const testApiConnection = async () => {
  try {
    console.log('Testing API connection...')
    
    // Test basic health endpoint
    console.log('1. Testing health endpoint...')
    const healthResponse = await fetch('http://localhost:5000/health')
    const healthData = await healthResponse.json()
    console.log('Health check result:', healthData)
    
    // Test API base URL
    console.log('2. Testing API base URL...')
    const baseResponse = await api.get('/health')
    console.log('API base URL test result:', baseResponse.data)
    
    return {
      success: true,
      message: 'API connection successful',
      health: healthData
    }
  } catch (error) {
    console.error('API connection test failed:', error)
    return {
      success: false,
      error: error.message || 'API connection failed',
      details: error
    }
  }
}

/**
 * Test admin create endpoint with sample data
 */
export const testAdminCreateEndpoint = async () => {
  try {
    console.log('Testing admin create endpoint access...')
    
    // This should fail with 401 or 403, but should reach the endpoint
    const response = await api.post('/admin/create', {
      adminName: 'Test Admin',
      email: 'test@guc.edu.eg',
      password: 'testpassword',
      role: 'Admin'
    })
    
    console.log('Unexpected success:', response.data)
    return {
      success: true,
      message: 'Admin endpoint accessible',
      data: response.data
    }
  } catch (error) {
    console.log('Expected error (need authentication):', error.response?.status, error.response?.data)
    
    if (error.response?.status === 401) {
      return {
        success: true,
        message: 'Admin endpoint accessible (authentication required)',
        status: 401
      }
    } else if (error.response?.status === 403) {
      return {
        success: true,
        message: 'Admin endpoint accessible (authorization required)',
        status: 403
      }
    } else {
      return {
        success: false,
        error: error.message || 'Admin endpoint test failed',
        status: error.response?.status,
        details: error.response?.data
      }
    }
  }
}

export default {
  testApiConnection,
  testAdminCreateEndpoint
}