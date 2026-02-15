import api from '../utils/api'

// Fetch vendor's booth applications with optional status filter and pagination
export const getVendorApplications = async (params = {}) => {
  try {
    const query = new URLSearchParams()
    if (params.status) query.append('status', params.status)
    if (params.page) query.append('page', params.page)
    if (params.limit) query.append('limit', params.limit)

    const resp = await api.get(`/vendor/me/applications?${query.toString()}`)
    return {
      success: true,
      data: resp.data.data || resp.data.applications || [],
      pagination: resp.data.pagination || {},
      message: resp.data.message
    }
  } catch (error) {
    return {
      success: false,
      error: error?.message || error?.data?.message || 'Failed to fetch applications',
      data: [],
      pagination: {}
    }
  }
}

// Fetch upcoming bazaars for vendors to apply to
export const getUpcomingBazaars = async (params = {}) => {
  try {
    const query = new URLSearchParams()
    if (params.page) query.append('page', params.page)
    if (params.limit) query.append('limit', params.limit)

    const resp = await api.get(`/vendor/bazaars?${query.toString()}`)
    return {
      success: true,
      data: resp.data.data || resp.data.bazaars || [],
      pagination: resp.data.pagination || {},
      message: resp.data.message
    }
  } catch (error) {
    return {
      success: false,
      error: error?.message || error?.data?.message || 'Failed to fetch bazaars',
      data: [],
      pagination: {}
    }
  }
}

// Apply to a specific bazaar event using unified endpoint
export const applyToBazaar = async (eventId, applicationData = {}) => {
  try {
    // Handle both FormData (with files) and regular object data
    let requestData;
    let headers = {};
    
    if (applicationData instanceof FormData) {
      // Add the required fields to FormData
      applicationData.append('type', 'bazaar');
      applicationData.append('eventId', eventId);
      requestData = applicationData;
      headers = {}; // Let axios handle FormData headers
    } else {
      // Regular object for backward compatibility
      const { attendees = [], boothSize, boothCode } = applicationData;
      requestData = { 
        type: 'bazaar',
        eventId,
        attendees, 
        boothSize, 
        boothCode
      };
      headers['Content-Type'] = 'application/json';
    }

    const resp = await api.post(`/vendor/applications`, requestData, { headers });
    return { 
      success: true, 
      data: resp.data.data || resp.data,
      message: resp.data.message 
    };
  } catch (error) {
    console.error('Bazaar application error:', error.response?.data || error);
    return { 
      success: false, 
      error: error?.response?.data?.message || error?.message || 'Failed to apply to bazaar'
    };
  }
}

// Apply for a platform booth (not tied to an event) using unified endpoint
export const applyForPlatformBooth = async (applicationData) => {
  try {
    console.log('Submitting platform booth application:', applicationData);
    
    // Handle both FormData (with files) and regular object data
    let requestData;
    let config = {};
    
    if (applicationData instanceof FormData) {
      // Add the type to FormData
      applicationData.append('type', 'booth');
      requestData = applicationData;
      // Don't set Content-Type header - let axios handle it for FormData
      config.headers = {};
      
      console.log('FormData contents:');
      for (let [key, value] of applicationData.entries()) {
        console.log(key, ':', value);
      }
    } else {
      // Regular object for backward compatibility
      const { attendees = [], boothSize, setupDuration, setupLocation, boothCode } = applicationData;
      requestData = { 
        type: 'booth',
        attendees, 
        boothSize, 
        setupDuration, 
        setupLocation, 
        boothCode
      };
      config.headers = { 'Content-Type': 'application/json' };
    }

    const resp = await api.post(`/vendor/applications`, requestData, config);
    
    console.log('Backend response:', resp.data);
    
    return { 
      success: true, 
      data: resp.data.data || resp.data,
      message: resp.data.message 
    };
  } catch (error) {
    console.error('Platform booth application error:', error.response?.data || error);
    return { 
      success: false, 
      error: error?.response?.data?.message || error?.message || 'Failed to apply for platform booth'
    };
  }
}// Fetch platform booth layout and occupancy
export const getPlatformBoothLayout = async () => {
  try {
    const resp = await api.get(`/vendor/platform/booths`)
    return { success: true, data: resp.data }
  } catch (error) {
    return { success: false, error: error?.message || error?.data?.message || 'Failed to fetch platform booth layout' }
  }
}

// Get vendor's uploaded documents (tax card, logo, profile picture)
export const getVendorDocuments = async () => {
  try {
    const resp = await api.get('/vendor/me/documents');
    return {
      success: true,
      data: resp.data.data || resp.data,
      message: resp.data.message
    };
  } catch (error) {
    console.error('Error fetching vendor documents:', error.response?.data || error);
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to fetch vendor documents'
    };
  }
};

// Update a specific vendor document (taxCard, companyLogo, profilePicture)
export const updateVendorDocument = async (type, file) => {
  try {
    if (!file) {
      return {
        success: false,
        error: 'No file provided'
      };
    }

    // Validate file type based on document type
    const allowedTypes = {
      taxCard: ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'],
      companyLogo: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
      profilePicture: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
    };

    if (!allowedTypes[type]) {
      return {
        success: false,
        error: `Invalid document type. Must be one of: ${Object.keys(allowedTypes).join(', ')}`
      };
    }

    if (!allowedTypes[type].includes(file.type)) {
      return {
        success: false,
        error: `Invalid file type for ${type}. Allowed types: ${allowedTypes[type].join(', ')}`
      };
    }

    // Check file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      return {
        success: false,
        error: 'File size must be less than 5MB'
      };
    }

    const formData = new FormData();
    formData.append('document', file);

    console.log(`Uploading ${type} document:`, file.name, file.size, 'bytes');

    const resp = await api.put(`/vendor/me/documents/${type}`, formData);
    
    console.log('Document upload response:', resp.data);

    return {
      success: true,
      data: resp.data.data || resp.data,
      message: resp.data.message || `${type} uploaded successfully`
    };
  } catch (error) {
    console.error(`Error uploading ${type}:`, error.response?.data || error);
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || `Failed to upload ${type}`
    };
  }
};

// Cancel a vendor application
export const cancelVendorApplication = async (applicationId) => {
  try {
    const resp = await api.delete(`/vendor/me/applications/${applicationId}`)
    return {
      success: true,
      data: resp.data.data || resp.data,
      message: resp.data.message || 'Application cancelled successfully'
    }
  } catch (error) {
    console.error('Cancel application error:', error.response?.data || error)
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to cancel application'
    }
  }
}

export default {
  getVendorApplications,
  getUpcomingBazaars,
  applyToBazaar,
  applyForPlatformBooth,
  getPlatformBoothLayout,
  getVendorDocuments,
  updateVendorDocument,
  cancelVendorApplication
}
