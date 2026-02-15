import api from '../utils/api'

// Get all users with filtering and pagination
export const getUsers = async (params = {}) => {
  try {
    const queryParams = new URLSearchParams()
    
    if (params.page) queryParams.append('page', params.page)
    if (params.limit) queryParams.append('limit', params.limit)
    if (params.search) queryParams.append('search', params.search)
    if (params.role) queryParams.append('role', params.role)
    if (params.status) queryParams.append('status', params.status)
    
    const response = await api.get(`/users?${queryParams.toString()}`)
    
    return {
      success: true,
      data: response.data.data || [],
      pagination: response.data.pagination || {}
    }
  } catch (error) {
    console.error('Error fetching users:', error)
    return {
      success: false,
      error: error.response?.data?.error || 'Failed to fetch users',
      data: [],
      pagination: {}
    }
  }
}

// Update user role
export const updateUserRole = async (userId, role) => {
  try {
    // NOTE: This endpoint may not exist on the backend yet
    // The API documentation doesn't show a PATCH /users/:id/role endpoint
    console.warn('AdminService: updateUserRole endpoint may not be implemented on backend')
    const response = await api.patch(`/users/${userId}/role`, { role })
    return {
      success: true,
      data: response.data
    }
  } catch (error) {
    console.error('AdminService: Error updating user role:', error)
    console.error('AdminService: This endpoint may not exist on the backend')
    return {
      success: false,
      error: error.response?.data?.error || 'Failed to update user role - endpoint may not exist'
    }
  }
}

// Update user status
export const updateUserStatus = async (userId, status) => {
  try {
    // NOTE: This endpoint may not exist on the backend yet
    // The API documentation doesn't show a PATCH /users/:id/status endpoint
    console.warn('AdminService: updateUserStatus endpoint may not be implemented on backend')
    const response = await api.patch(`/users/${userId}/status`, { status })
    return {
      success: true,
      data: response.data
    }
  } catch (error) {
    console.error('AdminService: Error updating user status:', error)
    console.error('AdminService: This endpoint may not exist on the backend')
    return {
      success: false,
      error: error.response?.data?.error || 'Failed to update user status - endpoint may not exist'
    }
  }
}

// Delete a user (admin action - soft delete)
export const deleteUser = async (userId) => {
  try {
    console.log('AdminService: Deleting user with ID:', userId)
    console.log('AdminService: Using endpoint: DELETE /admin/' + userId)
    
    const response = await api.delete(`/admin/${userId}`)
    
    console.log('AdminService: Delete response:', response.data)
    
    return {
      success: true,
      data: response.data,
      message: response.data.message || 'User deleted successfully'
    }
  } catch (error) {
    console.error('AdminService: Error deleting user:', error)
    console.error('AdminService: Error response:', error.response?.data)
    console.error('AdminService: Error status:', error.response?.status)
    
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error || 
                        error.message || 
                        'Failed to delete user'
    
    return {
      success: false,
      error: errorMessage,
      status: error.response?.status
    }
  }
}

// Create a new admin user (admin action)
export const createUser = async (userData, role) => {
  try {
    console.log('AdminService: Creating admin user with data:', userData)
    console.log('AdminService: Using endpoint: POST /admin/create')
    
    // Use the admin create endpoint for creating admin and events office users
    const response = await api.post('/admin/administrators', userData)
    
    console.log('AdminService: API response received:', response.data)
    
    return {
      success: true,
      data: response.data,
      message: response.data.message || 'Admin user created successfully'
    }
  } catch (error) {
    console.error('AdminService: Error creating admin user:', error)
    console.error('AdminService: Error response:', error.response?.data)
    console.error('AdminService: Error status:', error.response?.status)
    
    // Extract error message from different possible locations
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error || 
                        error.message || 
                        'Failed to create admin user'
    
    return {
      success: false,
      error: errorMessage,
      status: error.response?.status
    }
  }
}

// Get all bazaars
export const getBazaars = async (params = {}) => {
  try {
    const queryParams = new URLSearchParams()
    
    if (params.page) queryParams.append('page', params.page)
    if (params.limit) queryParams.append('limit', params.limit)
    if (params.search) queryParams.append('search', params.search)
    
    const response = await api.get(`/admin/bazaars?${queryParams.toString()}`)
    
    return {
      success: true,
      data: response.data.bazaars || [],
      pagination: response.data.pagination || {}
    }
  } catch (error) {
    console.error('Error fetching bazaars:', error)
    return {
      success: false,
      error: error.response?.data?.error || 'Failed to fetch bazaars',
      data: [],
      pagination: {}
    }
  }
}

// Get all booth applications
export const getBooths = async (params = {}) => {
  try {
    const queryParams = new URLSearchParams()
    
    if (params.page) queryParams.append('page', params.page)
    if (params.limit) queryParams.append('limit', params.limit)
    if (params.search) queryParams.append('search', params.search)
    if (params.status) queryParams.append('status', params.status)
    
    const response = await api.get(`/admin/booth-applications?${queryParams.toString()}`)
    
    return {
      success: true,
      data: response.data.applications || [],
      pagination: response.data.pagination || {}
    }
  } catch (error) {
    console.error('Error fetching booth applications:', error)
    return {
      success: false,
      error: error.response?.data?.error || 'Failed to fetch booth applications',
      data: [],
      pagination: {}
    }
  }
}

// Get signup requests
export const getSignupRequests = async (params = {}) => {
  try {
    const queryParams = new URLSearchParams()
    
    if (params.page) queryParams.append('page', params.page)
    if (params.limit) queryParams.append('limit', params.limit)
    if (params.search) queryParams.append('search', params.search)
    if (params.status) queryParams.append('status', params.status)
    
    const response = await api.get(`/admin/signup-requests?${queryParams.toString()}`)
    
    return {
      success: true,
      data: response.data.requests || [],
      pagination: response.data.pagination || {}
    }
  } catch (error) {
    console.error('Error fetching signup requests:', error)
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to fetch signup requests',
      data: [],
      pagination: {}
    }
  }
}

// Update signup request status (approve/reject)
export const updateSignupRequestStatus = async (requestId, status, assignedRole = null) => {
  try {
    const payload = { status }
    
    // Only include assignedRole if approving
    if (status === 'approved' && assignedRole) {
      payload.assignedRole = assignedRole
    }
    
    const response = await api.patch(`/admin/signup-requests/${requestId}`, payload)
    return {
      success: true,
      data: response.data
    }
  } catch (error) {
    console.error('Error updating signup request status:', error)
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to update signup request status'
    }
  }
}

// Approve signup request with role assignment (convenience wrapper)
export const approveSignupRequest = async (requestId, assignedRole) => {
  return updateSignupRequestStatus(requestId, 'approved', assignedRole)
}

// Reject signup request (convenience wrapper)
export const rejectSignupRequest = async (requestId) => {
  return updateSignupRequestStatus(requestId, 'rejected')
}

// Get vendor applications (booth/bazaar requests)
export const getVendorApplications = async (params = {}) => {
  try {
    const queryParams = new URLSearchParams()
    
    if (params.page) queryParams.append('page', params.page)
    if (params.limit) queryParams.append('limit', params.limit)
    if (params.vendor) queryParams.append('vendor', params.vendor)
    if (params.status) queryParams.append('status', params.status)
    if (params.type) queryParams.append('type', params.type) // 'bazaar' | 'platform'

    const response = await api.get(`/admin/vendor-applications?${queryParams.toString()}`)

    return {
      success: true,
      data: response.data.applications || [],
      pagination: response.data.pagination || {}
    }
  } catch (error) {
    console.error('Error fetching vendor applications:', error)
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to fetch vendor applications',
      data: [],
      pagination: {}
    }
  }
}

// Update vendor application status (approve/reject)
export const updateVendorApplicationStatus = async (applicationId, status) => {
  try {
    const response = await api.patch(`/admin/vendor-applications/${applicationId}/status`, { status })
    return {
      success: true,
      data: response.data
    }
  } catch (error) {
    console.error('Error updating vendor application status:', error)
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to update vendor application status'
    }
  }
}
