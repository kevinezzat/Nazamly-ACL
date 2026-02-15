import api from '../utils/api';

/**
 * Report Service
 * Handles report API calls for Events Office and Admin roles
 */

/**
 * Fetch attendance report for all events
 * @param {Object} filters - Optional filters
 * @param {string} filters.eventName - Filter by event name
 * @param {string} filters.eventType - Filter by event type
 * @param {string} filters.startDate - Filter events from this date
 * @param {string} filters.endDate - Filter events to this date
 * @param {string} filters.status - Filter by event status
 * @param {number} filters.page - Page number for pagination
 * @param {number} filters.limit - Items per page
 * @returns {Promise<Object>} Attendance report data
 */
export const getAttendanceReport = async (filters = {}) => {
  try {
    const params = new URLSearchParams();
    
    if (filters.eventName) params.append('eventName', filters.eventName);
    if (filters.eventType) params.append('eventType', filters.eventType);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.status) params.append('status', filters.status);
    if (filters.page) params.append('page', filters.page);
    if (filters.limit) params.append('limit', filters.limit);

    const response = await api.get(`/reports/attendance?${params.toString()}`);
    
    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to fetch attendance report'
    };
  }
};

/**
 * Fetch detailed attendance report for a single event
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} Detailed event attendance data
 */
export const getEventAttendanceReport = async (eventId) => {
  try {
    const response = await api.get(`/reports/attendance/${eventId}`);
    
    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to fetch event attendance report'
    };
  }
};

/**
 * Fetch sales/revenue report for all paid events
 * @param {Object} filters - Optional filters
 * @param {string} filters.eventType - Filter by event type
 * @param {string} filters.startDate - Filter events from this date
 * @param {string} filters.endDate - Filter events to this date
 * @param {string} filters.sortByRevenue - Sort by revenue ('asc' or 'desc')
 * @param {number} filters.page - Page number for pagination
 * @param {number} filters.limit - Items per page
 * @returns {Promise<Object>} Sales report data
 */
export const getSalesReport = async (filters = {}) => {
  try {
    const params = new URLSearchParams();
    
    if (filters.eventType) params.append('eventType', filters.eventType);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.sortByRevenue) params.append('sortByRevenue', filters.sortByRevenue);
    if (filters.page) params.append('page', filters.page);
    if (filters.limit) params.append('limit', filters.limit);

    const response = await api.get(`/reports/sales?${params.toString()}`);
    
    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to fetch sales report'
    };
  }
};

export default {
  getAttendanceReport,
  getEventAttendanceReport,
  getSalesReport
};
