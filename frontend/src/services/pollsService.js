import api from '../utils/api';

/**
 * Fetch all active polls available for the current user
 * @returns {Promise<{success: boolean, data: Array, message?: string}>}
 */
export const fetchActivePolls = async () => {
  try {
    const response = await api.get('/polls');
    return { success: true, data: response.data };
  } catch (error) {
    console.error('Error fetching polls:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch polls'
    };
  }
};

/**
 * Cast a vote for a specific poll option
 * @param {string} pollId 
 * @param {string} applicationId 
 * @returns {Promise<{success: boolean, data?: Object, message?: string}>}
 */
export const castVote = async (pollId, applicationId) => {
  try {
    const response = await api.post('/votes', {
      poll: pollId,
      votedForApplication: applicationId
    });
    return { success: true, data: response.data };
  } catch (error) {
    console.error('Error casting vote:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to cast vote'
    };
  }
};
