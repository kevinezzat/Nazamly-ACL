import api from '../utils/api';

/**
 * Authentication Service
 * Handles all authentication-related API calls
 */

/**
 * User signup based on role
 * @param {string} role - User role (Student, Vendor, Staff)
 * @param {object} userData - User registration data
 * @returns {Promise} API response
 */
export const signup = async (role, userData) => {
  try {
    // Include role in the request body
    const response = await api.post('/auth/signup', {
      role,
      ...userData
    });
    return {
      success: true,
      data: response.data,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Signup failed',
    };
  }
};

/**
 * Student signup
 * @param {object} data - { email, password, firstName, lastName, universityId }
 */
export const signupStudent = async (data) => {
  return await signup('Student', data);
};

/**
 * Vendor signup with file uploads
 * @param {object} data - { email, password, companyName, taxCard, companyLogo, profilePicture }
 */
export const signupVendor = async (data) => {
  try {
    console.log('Starting vendor signup...', { email: data.email, hasFiles: !!(data.taxCard || data.companyLogo || data.profilePicture) });
    
    // Check if files are included (for vendor signup)
    const hasFiles = data.taxCard || data.companyLogo || data.profilePicture;
    
    if (hasFiles) {
      // Use FormData for file uploads
      const formData = new FormData();
      formData.append('role', 'Vendor');
      formData.append('email', data.email);
      formData.append('password', data.password);
      formData.append('companyName', data.companyName);
      
      if (data.taxCard) {
        console.log('Appending tax card:', data.taxCard.name);
        formData.append('taxCard', data.taxCard);
      }
      
      if (data.companyLogo) {
        console.log('Appending company logo:', data.companyLogo.name);
        formData.append('companyLogo', data.companyLogo);
      }

      if (data.profilePicture) {
        console.log('Appending profile picture:', data.profilePicture.name);
        formData.append('profilePicture', data.profilePicture);
      }
      
      console.log('Sending FormData to /auth/signup...');
      // DO NOT set Content-Type header - browser sets it automatically with boundary
      const response = await api.post('/auth/signup', formData);
      
      console.log('Vendor signup success:', response.data);
      return {
        success: true,
        data: response.data,
        message: response.data.message,
      };
    } else {
      // Fallback to regular signup for vendors without files
      console.log('No files provided, using regular signup');
      return await signup('Vendor', data);
    }
  } catch (error) {
    console.error('Vendor signup error details:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status
    });
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Vendor signup failed',
    };
  }
};

/**
 * Staff signup request (requires admin approval)
 * @param {object} data - { email, password, firstName, lastName, universityId }
 */
export const signupStaff = async (data) => {
  return await signup('Staff', data);
};

/**
 * User login
 * @param {object} credentials - { email, password }
 */
export const login = async (credentials) => {
  try {
    // Backend sets httpOnly cookie; we just persist user locally for UI state
    const response = await api.post('/auth/login', credentials);
    // Persist user info for client UI state
    if (response.data?.user) {
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
    // Persist JWT token (for Authorization header usage)
    if (response.data?.token) {
      localStorage.setItem('token', response.data.token);
    }
    
    return {
      success: true,
      data: response.data,
      user: response.data.user,
    };
  } catch (error) {
    return {
      success: false,
      error: error?.message || error?.data?.message || 'Login failed',
    };
  }
};

/**
 * User logout
 */
export const logout = async () => {
  try {
    await api.post('/auth/logout');
  } catch (error) {
    // Even if server fails, clear client state
    console.warn('Logout API failed, clearing client state anyway', error?.message);
  } finally {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  }
};

/**
 * Get current user from localStorage
 */
export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};

/**
 * Check if user is authenticated
 */
export const isAuthenticated = () => {
  return !!localStorage.getItem('user');
};

export default {
  signup,
  signupStudent,
  signupVendor,
  signupStaff,
  login,
  logout,
  getCurrentUser,
  isAuthenticated,
};
