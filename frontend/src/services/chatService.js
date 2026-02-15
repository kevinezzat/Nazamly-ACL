import { io } from 'socket.io-client';
import api from '../utils/api';

/**
 * Chat Service
 * Handles real-time chat communication via Socket.io and REST API calls
 */

const SERVER_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

/**
 * Get chat message history for an event
 * @param {string} eventId - Event ID
 * @param {number} limit - Maximum number of messages (default: 100)
 * @returns {Promise<{success: boolean, messages: Array, count: number}>}
 */
export const getChatHistory = async (eventId, limit = 100) => {
  try {
    console.log('📥 Fetching chat history for event:', eventId);
    const response = await api.get(`/chat/${eventId}`, {
      params: { limit }
    });
    
    console.log('📥 Raw API response:', response.data);
    
    // Backend returns: { message, data: { eventId, eventTitle, messageCount, messages } }
    const chatData = response.data.data || response.data;
    
    console.log('✅ Chat history loaded:', {
      messageCount: chatData.messageCount || chatData.count || 0,
      messages: chatData.messages?.length || 0
    });
    
    return {
      success: true,
      messages: chatData.messages || [],
      count: chatData.messageCount || chatData.count || 0,
      eventTitle: chatData.eventTitle
    };
  } catch (error) {
    console.error('❌ Error fetching chat history:', error);
    console.error('❌ Error details:', error.response?.data || error.message);
    return {
      success: false,
      messages: [],
      count: 0,
      error: error.message || 'Failed to fetch chat history'
    };
  }
};

/**
 * Get chat statistics for an event
 * @param {string} eventId - Event ID
 * @returns {Promise<{success: boolean, stats: Object}>}
 */
export const getChatStats = async (eventId) => {
  try {
    const response = await api.get(`/chat/${eventId}/stats`);
    
    // Backend returns: { message, data: { eventId, eventTitle, totalMessages, ... } }
    const statsData = response.data.data || response.data;
    
    return {
      success: true,
      stats: statsData
    };
  } catch (error) {
    console.error('Error fetching chat stats:', error);
    return {
      success: false,
      stats: {},
      error: error.message || 'Failed to fetch chat stats'
    };
  }
};

/**
 * Create and configure a Socket.io connection for chat
 * @returns {Socket} Socket.io client instance
 */
export const createChatSocket = () => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    console.error('No authentication token found');
    return null;
  }

  const socket = io(SERVER_URL, {
    auth: {
      token
    },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 10000
  });

  // Connection event handlers
  socket.on('connect', () => {
    console.log('✅ Chat socket connected:', socket.id);
  });

  socket.on('connect_error', (error) => {
    console.error('❌ Chat socket connection error:', error.message);
  });

  socket.on('disconnect', (reason) => {
    console.log('🔌 Chat socket disconnected:', reason);
  });

  socket.on('error', (error) => {
    console.error('❌ Chat socket error:', error);
  });

  return socket;
};

/**
 * Join an event chat room
 * @param {Socket} socket - Socket.io instance
 * @param {string} eventId - Event ID to join
 * @returns {Promise<{success: boolean, message: string, eventId: string}>}
 */
export const joinEventRoom = (socket, eventId) => {
  return new Promise((resolve) => {
    if (!socket || !socket.connected) {
      resolve({ success: false, message: 'Socket not connected' });
      return;
    }

    socket.emit('join_event', { eventId }, (response) => {
      if (response?.success) {
        console.log('✅ Joined event room:', response.message);
        resolve(response);
      } else {
        console.error('❌ Failed to join event room:', response?.message);
        resolve({ success: false, message: response?.message || 'Failed to join room' });
      }
    });
  });
};

/**
 * Leave an event chat room
 * @param {Socket} socket - Socket.io instance
 * @param {string} eventId - Event ID to leave
 * @returns {Promise<{success: boolean, message: string}>}
 */
export const leaveEventRoom = (socket, eventId) => {
  return new Promise((resolve) => {
    if (!socket || !socket.connected) {
      resolve({ success: false, message: 'Socket not connected' });
      return;
    }

    socket.emit('leave_event', { eventId }, (response) => {
      if (response?.success) {
        console.log('✅ Left event room:', response.message);
        resolve(response);
      } else {
        console.error('❌ Failed to leave event room:', response?.message);
        resolve({ success: false, message: response?.message || 'Failed to leave room' });
      }
    });
  });
};

/**
 * Send a message to the event chat
 * @param {Socket} socket - Socket.io instance
 * @param {string} eventId - Event ID
 * @param {string} messageContent - Message text
 * @returns {Promise<{success: boolean, message: Object}>}
 */
export const sendMessage = (socket, eventId, messageContent) => {
  return new Promise((resolve) => {
    if (!socket || !socket.connected) {
      resolve({ success: false, message: 'Socket not connected' });
      return;
    }

    if (!messageContent || !messageContent.trim()) {
      resolve({ success: false, message: 'Message content is required' });
      return;
    }

    socket.emit('send_message', { eventId, messageContent: messageContent.trim() }, (response) => {
      if (response?.success) {
        console.log('✅ Message sent:', response.message);
        resolve(response);
      } else {
        console.error('❌ Failed to send message:', response?.message);
        resolve({ success: false, message: response?.message || 'Failed to send message' });
      }
    });
  });
};

/**
 * Edit a message
 * @param {Socket} socket - Socket.io instance
 * @param {string} messageId - Message ID to edit
 * @param {string} newContent - New message content
 * @returns {Promise<{success: boolean, messageId: string, newContent: string, isEdited: boolean}>}
 */
export const editMessage = (socket, messageId, newContent) => {
  return new Promise((resolve) => {
    if (!socket || !socket.connected) {
      resolve({ success: false, message: 'Socket not connected' });
      return;
    }

    if (!newContent || !newContent.trim()) {
      resolve({ success: false, message: 'Message content is required' });
      return;
    }

    socket.emit('update_message', { messageId, newContent: newContent.trim() }, (response) => {
      if (response?.success) {
        console.log('✅ Message edited:', messageId);
        resolve(response);
      } else {
        console.error('❌ Failed to edit message:', response?.message);
        resolve({ success: false, message: response?.message || 'Failed to edit message' });
      }
    });
  });
};

/**
 * Delete a message
 * @param {Socket} socket - Socket.io instance
 * @param {string} messageId - Message ID to delete
 * @returns {Promise<{success: boolean, messageId: string, isDeleted: boolean}>}
 */
export const deleteMessage = (socket, messageId) => {
  return new Promise((resolve) => {
    if (!socket || !socket.connected) {
      resolve({ success: false, message: 'Socket not connected' });
      return;
    }

    socket.emit('delete_message', { messageId }, (response) => {
      if (response?.success) {
        console.log('✅ Message deleted:', messageId);
        resolve(response);
      } else {
        console.error('❌ Failed to delete message:', response?.message);
        resolve({ success: false, message: response?.message || 'Failed to delete message' });
      }
    });
  });
};

/**
 * Check if a message is still editable (within 15-minute window)
 * @param {string} editableUntil - ISO timestamp string
 * @returns {boolean}
 */
export const isMessageEditable = (editableUntil) => {
  if (!editableUntil) return false;
  const deadline = new Date(editableUntil);
  const now = new Date();
  return now < deadline;
};

/**
 * Format timestamp for display
 * @param {string} timestamp - ISO timestamp string
 * @returns {string} Formatted time (e.g., "10:30 AM")
 */
export const formatMessageTime = (timestamp) => {
  if (!timestamp) return '';
  try {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return '';
  }
};

/**
 * Format date for display
 * @param {string} timestamp - ISO timestamp string
 * @returns {string} Formatted date (e.g., "Dec 11, 2025")
 */
export const formatMessageDate = (timestamp) => {
  if (!timestamp) return '';
  try {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return '';
  }
};
