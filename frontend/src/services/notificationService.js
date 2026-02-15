import api from '../utils/api'

// Get notifications for the current user
export const getNotifications = async (params = {}) => {
  try {
    const query = new URLSearchParams()
    if (params.unreadOnly) query.append('unreadOnly', 'true')
    if (params.limit) query.append('limit', params.limit)
    if (params.page) query.append('page', params.page)
    if (params.type) query.append('type', params.type)

    const resp = await api.get(`/notifications?${query.toString()}`)
    return {
      success: true,
      data: resp.data.data || resp.data.notifications || [],
      pagination: resp.data.pagination || {},
      unreadCount: resp.data.unreadCount || 0
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to fetch notifications',
      data: [],
      unreadCount: 0
    }
  }
}

// Mark notification as read
export const markNotificationAsRead = async (notificationId) => {
  try {
    const resp = await api.patch(`/notifications/${notificationId}/read`)
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to mark notification as read'
    }
  }
}

// Mark all notifications as read
export const markAllNotificationsAsRead = async () => {
  try {
    const resp = await api.patch('/notifications/read-all')
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to mark all notifications as read'
    }
  }
}

// Delete notification
export const deleteNotification = async (notificationId) => {
  try {
    const resp = await api.delete(`/notifications/${notificationId}`)
    return {
      success: true,
      data: resp.data
    }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.message || error?.message || 'Failed to delete notification'
    }
  }
}

export default {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification
}