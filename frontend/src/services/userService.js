import api from '../utils/api';

/**
 * Upload profile picture
 * @param {File} file - Image file to upload
 * @returns {Promise<Object>} Response data
 */
export const uploadProfilePicture = async (file) => {
  try {
    const formData = new FormData();
    formData.append('profilePicture', file);

    const response = await api.post('/users/me/profile-picture', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return {
      success: true,
      profilePicture: response.data.data.profilePicture,
      message: response.data.message
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to upload profile picture'
    };
  }
};

/**
 * Delete profile picture
 * @returns {Promise<Object>} Response data
 */
export const deleteProfilePicture = async () => {
  try {
    const response = await api.delete('/users/me/profile-picture');
    return {
      success: true,
      message: response.data.message
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to delete profile picture'
    };
  }
};
