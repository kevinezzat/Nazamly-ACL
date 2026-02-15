import api from '../utils/api';

const makeAPICall = async (apiCall, operation) => {
  try {
    const response = await apiCall();
    return {
      success: true,
      data: response.data,
      message: response.data?.message || `${operation} successful`,
    };
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || `Failed to ${operation.toLowerCase()}`,
      status: error?.response?.status,
    };
  }
};

export const createPoll = async (pollData) => {
  return makeAPICall(
    () => api.post('/polls', pollData),
    'Create poll'
  );
};

export const getPolls = async (params = {}) => {
  return makeAPICall(
    () => api.get('/polls', { params }),
    'Fetch polls'
  );
};

export const deletePoll = async (pollId) => {
  return makeAPICall(
    () => api.delete(`/polls/${pollId}`),
    'Delete poll'
  );
};

export const getPendingBoothApplications = async () => {
  return makeAPICall(
    () => api.get('/admin/vendor-applications', { params: { status: 'pending', type: 'platform' } }),
    'Fetch pending platform booth applications'
  );
};

export default {
  createPoll,
  getPolls,
  deletePoll,
  getPendingBoothApplications
};
