import api from '../utils/api';

// Map backend response to frontend format
const mapMatchRequest = (req) => {
  if (!req) return null;
  return {
    id: req._id,
    requesterName: req.user ? `${req.user.firstName} ${req.user.lastName}` : 'Unknown',
    requesterRole: req.user ? req.user.role : 'Student',
    courtName: req.court ? req.court.name : 'Unknown Court',
    courtId: req.court ? req.court._id : req.court,
    date: new Date(req.date).toISOString().split('T')[0],
    time: req.timeSlot,
    sport: req.sport,
    level: req.skillLevel,
    contact: req.contactInfo,
    capacity: req.capacity || 2,
    currentPlayers: req.currentPlayers || 1,
    joinedPlayers: req.joinedPlayers || [],
    isMine: false // You might want to set this based on current user
  };
};

export const fetchMatchRequests = async (filters = {}) => {
  try {
    const response = await api.get('/match-requests', { params: filters });
    return {
      success: true,
      data: response.data.data.map(mapMatchRequest)
    };
  } catch (error) {
    console.error('Error fetching match requests:', error);
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to fetch match requests'
    };
  }
};

export const createMatchRequest = async (data) => {
  try {
    // Map frontend data to backend format
    const payload = {
      courtId: data.courtId,
      sport: data.sport,
      date: data.date,
      timeSlot: data.time,
      skillLevel: data.level,
      contactInfo: data.contact,
      capacity: parseInt(data.capacity) || 2
    };

    const response = await api.post('/match-requests', payload);
    return {
      success: true,
      data: mapMatchRequest(response.data.data)
    };
  } catch (error) {
    console.error('Error creating match request:', error);
    throw error; // Let the component handle the error toast
  }
};

export const getMyMatchRequests = async () => {
  try {
    const response = await api.get('/match-requests/my-requests');
    return {
      success: true,
      data: response.data.data.map(mapMatchRequest)
    };
  } catch (error) {
    console.error('Error fetching my match requests:', error);
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to fetch my match requests'
    };
  }
};

export const deleteMatchRequest = async (requestId) => {
  try {
    const response = await api.delete(`/match-requests/${requestId}`);
    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    console.error('Error deleting match request:', error);
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to delete match request'
    };
  }
};

export const joinMatchRequest = async (requestId) => {
  try {
    const response = await api.post(`/match-requests/${requestId}/join`);
    return {
      success: true,
      data: mapMatchRequest(response.data.data)
    };
  } catch (error) {
    console.error('Error joining match request:', error);
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to join match request'
    };
  }
};


