import React, { useState, useEffect, useCallback, useRef } from 'react';
import ChatButton from './ChatButton';
import ChatWindow from './ChatWindow';
import {
  createChatSocket,
  getChatHistory,
  joinEventRoom,
  leaveEventRoom,
  sendMessage as sendMessageService,
  editMessage as editMessageService,
  deleteMessage as deleteMessageService
} from '../../services/chatService';
import useAuth from '../../hooks/useAuth';

/**
 * EventChatFeature Component
 * Container managing socket lifecycle, state, and coordinating button + window
 * 
 * @param {string} eventId - Event ID for the chat room
 * @param {string} eventName - Event name for display
 */
const EventChatFeature = ({ eventId, eventName = 'Event Chat' }) => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const socketRef = useRef(null);
  const lastReadTimestampRef = useRef(null);

  // Load last read timestamp from localStorage
  useEffect(() => {
    if (eventId) {
      const stored = localStorage.getItem(`chat_last_read_${eventId}`);
      if (stored) {
        lastReadTimestampRef.current = new Date(stored);
      }
    }
  }, [eventId]);

  // Save last read timestamp when chat is opened
  useEffect(() => {
    if (isOpen && eventId) {
      const now = new Date().toISOString();
      localStorage.setItem(`chat_last_read_${eventId}`, now);
      lastReadTimestampRef.current = new Date(now);
      setUnreadCount(0);
    }
  }, [isOpen, eventId]);

  // Calculate unread count based on last read timestamp
  const updateUnreadCount = useCallback((messageList) => {
    if (!lastReadTimestampRef.current || isOpen) {
      setUnreadCount(0);
      return;
    }

    const currentUserId = user?._id || user?.id;
    const unread = messageList.filter(msg => {
      const msgTime = new Date(msg.timestamp);
      const isFromOther = String(msg.senderId?._id || msg.senderId?.id || msg.senderId) !== String(currentUserId);
      return isFromOther && msgTime > lastReadTimestampRef.current;
    }).length;

    setUnreadCount(unread);
  }, [isOpen, user]);

  // Initialize socket connection and load history
  useEffect(() => {
    if (!eventId || !user) return;

    let mounted = true;

    const initChat = async () => {
      // Create socket connection
      const socket = createChatSocket();
      
      if (!socket) {
        console.error('Failed to create chat socket');
        return;
      }

      socketRef.current = socket;

      // Connection status handlers
      socket.on('connect', async () => {
        if (!mounted) return;
        console.log('✅ Chat connected');
        setIsConnected(true);

        // Join the event room
        const joinResponse = await joinEventRoom(socket, eventId);
        if (!joinResponse.success) {
          console.error('Failed to join event room:', joinResponse.message);
        }
      });

      socket.on('disconnect', () => {
        if (!mounted) return;
        console.log('🔌 Chat disconnected');
        setIsConnected(false);
      });

      socket.on('connect_error', (error) => {
        console.error('❌ Chat connection error:', error);
        if (!mounted) return;
        setIsConnected(false);
      });

      // Listen for new messages
      socket.on('new_message', (message) => {
        if (!mounted) return;
        console.log('📨 New message received:', message);
        
        setMessages(prev => {
          const updated = [...prev, message];
          updateUnreadCount(updated);
          return updated;
        });

        // Play notification sound if chat is closed
        if (!isOpen) {
          try {
            const audio = document.getElementById('chat-notification-sound');
            if (audio) {
              audio.volume = 0.5;
              audio.play().catch(() => {
                // Autoplay may be blocked - ignore
              });
            }
          } catch (error) {
            // Ignore audio errors
          }
        }
      });

      // Listen for message updates
      socket.on('message_updated', (update) => {
        if (!mounted) return;
        console.log('📝 Message updated:', update);
        
        setMessages(prev =>
          prev.map(msg =>
            msg._id === update.messageId
              ? { ...msg, messageContent: update.newContent, isEdited: true }
              : msg
          )
        );
      });

      // Listen for message deletions
      socket.on('message_deleted', (deletion) => {
        if (!mounted) return;
        console.log('🗑️ Message deleted:', deletion);
        
        setMessages(prev => prev.filter(msg => msg._id !== deletion.messageId));
      });

      // Load chat history
      const historyResponse = await getChatHistory(eventId, 100);
      console.log('📜 Chat history response:', historyResponse);
      if (mounted && historyResponse.success) {
        console.log('✅ Setting messages:', historyResponse.messages.length, 'messages');
        setMessages(historyResponse.messages);
        updateUnreadCount(historyResponse.messages);
      } else {
        console.warn('⚠️ Failed to load chat history:', historyResponse.error);
      }
    };

    initChat();

    // Cleanup on unmount
    return () => {
      mounted = false;
      
      if (socketRef.current) {
        // Leave the room
        leaveEventRoom(socketRef.current, eventId).catch(() => {
          // Ignore errors during cleanup
        });
        
        // Disconnect socket
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [eventId, user, updateUnreadCount, isOpen]);

  // Handle sending a new message
  const handleSendMessage = async (messageContent) => {
    if (!socketRef.current || !isConnected || !messageContent.trim()) {
      return;
    }

    setIsSending(true);
    try {
      const response = await sendMessageService(socketRef.current, eventId, messageContent);
      
      if (!response.success) {
        alert(response.message || 'Failed to send message');
      }
      // Note: The message will be added via the 'new_message' socket event
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    } finally {
      setIsSending(false);
    }
  };

  // Handle editing a message
  const handleEditMessage = async (messageId, newContent) => {
    if (!socketRef.current || !isConnected || !newContent.trim()) {
      return;
    }

    try {
      const response = await editMessageService(socketRef.current, messageId, newContent);
      
      if (!response.success) {
        alert(response.message || 'Failed to edit message');
      }
      // Note: The message will be updated via the 'message_updated' socket event
    } catch (error) {
      console.error('Error editing message:', error);
      alert('Failed to edit message');
    }
  };

  // Handle deleting a message
  const handleDeleteMessage = async (messageId) => {
    if (!socketRef.current || !isConnected) {
      return;
    }

    try {
      const response = await deleteMessageService(socketRef.current, messageId);
      
      if (!response.success) {
        alert(response.message || 'Failed to delete message');
      }
      // Note: The message will be removed via the 'message_deleted' socket event
    } catch (error) {
      console.error('Error deleting message:', error);
      alert('Failed to delete message');
    }
  };

  return (
    <>
      <ChatButton
        hasUnread={unreadCount > 0}
        unreadCount={unreadCount}
        onClick={() => setIsOpen(true)}
        isOpen={isOpen}
      />

      <ChatWindow
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        messages={messages}
        onSendMessage={handleSendMessage}
        onEditMessage={handleEditMessage}
        onDeleteMessage={handleDeleteMessage}
        isConnected={isConnected}
        isSending={isSending}
        eventName={eventName}
      />
    </>
  );
};

export default EventChatFeature;
