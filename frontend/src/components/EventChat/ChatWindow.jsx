import React, { useEffect, useRef, useState } from 'react';
import { X, Send, Edit2, Trash2, Check, XCircle } from 'lucide-react';
import { formatMessageTime, isMessageEditable } from '../../services/chatService';
import useAuth from '../../hooks/useAuth';

/**
 * ChatWindow Component
 * Displays message list with differentiated sender bubbles and input bar
 * 
 * @param {boolean} isOpen - Whether chat window is visible
 * @param {function} onClose - Close handler
 * @param {Array} messages - Array of message objects
 * @param {function} onSendMessage - Send message handler
 * @param {function} onEditMessage - Edit message handler
 * @param {function} onDeleteMessage - Delete message handler
 * @param {boolean} isConnected - Socket connection status
 * @param {boolean} isSending - Whether a message is being sent
 * @param {string} eventName - Event name for header
 */
const ChatWindow = ({
  isOpen,
  onClose,
  messages = [],
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  isConnected = false,
  isSending = false,
  eventName = 'Event Chat'
}) => {
  const { user } = useAuth();
  const [inputValue, setInputValue] = useState('');
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editValue, setEditValue] = useState('');
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive or chat opens
  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = async () => {
    if (!inputValue.trim() || isSending || !isConnected) return;
    
    await onSendMessage(inputValue.trim());
    setInputValue('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const startEdit = (message) => {
    setEditingMessageId(message._id);
    setEditValue(message.messageContent);
  };

  const cancelEdit = () => {
    setEditingMessageId(null);
    setEditValue('');
  };

  const saveEdit = async (messageId) => {
    if (!editValue.trim()) {
      cancelEdit();
      return;
    }

    await onEditMessage(messageId, editValue.trim());
    cancelEdit();
  };

  const handleDelete = async (messageId) => {
    if (window.confirm('Are you sure you want to delete this message?')) {
      await onDeleteMessage(messageId);
    }
  };

  // Check if message belongs to current user
  const isOwnMessage = (message) => {
    const currentUserId = user?._id || user?.id;
    const messageSenderId = message.senderId?._id || message.senderId?.id || message.senderId;
    return currentUserId && messageSenderId && String(currentUserId) === String(messageSenderId);
  };

  // Get display name based on role
  const getDisplayName = (message) => {
    return message.senderName || 'Unknown User';
  };

  // Get profile picture URL
  const getProfilePicture = (message) => {
    return message.senderProfilePicture?.url || null;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-black/60 flex items-center justify-center p-4">
      <div 
        className="relative bg-white rounded-lg shadow-2xl w-full max-w-2xl h-[600px] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-indigo-600 text-white rounded-t-lg">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-lg">{eventName}</h3>
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-indigo-700 rounded-full transition-colors"
            aria-label="Close chat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Connection Status */}
        {!isConnected && (
          <div className="px-4 py-2 bg-yellow-50 text-yellow-800 text-sm border-b border-yellow-200">
            ⚠️ Connecting to chat server...
          </div>
        )}

        {/* Messages Container */}
        <div 
          ref={messagesContainerRef}
          className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-slate-50"
        >
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full text-slate-400 text-sm">
              No messages yet. Start the conversation!
            </div>
          ) : (
            messages.map((message, index) => {
              const isOwn = isOwnMessage(message);
              const isEditing = editingMessageId === message._id;
              const canEdit = isOwn && isMessageEditable(message.editableUntil);
              const profilePic = getProfilePicture(message);
              const displayName = getDisplayName(message);

              return (
                <div
                  key={message._id || index}
                  className={`flex gap-2 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  {/* Profile Picture */}
                  <div className="flex-shrink-0">
                    {profilePic ? (
                      <img
                        src={profilePic}
                        alt={displayName}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-slate-300 flex items-center justify-center text-slate-700 text-sm font-medium">
                        {displayName.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>

                  {/* Message Bubble */}
                  <div className={`flex-1 max-w-[70%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
                    {/* Sender Name & Time */}
                    <div className={`flex items-center gap-2 mb-1 text-xs text-slate-500 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                      <span className="font-medium">{displayName}</span>
                      <span>•</span>
                      <span>{formatMessageTime(message.timestamp)}</span>
                      {message.isEdited && (
                        <>
                          <span>•</span>
                          <span className="italic">edited</span>
                        </>
                      )}
                    </div>

                    {/* Message Content */}
                    {isEditing ? (
                      <div className="w-full space-y-2">
                        <textarea
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm resize-none"
                          rows={2}
                          autoFocus
                        />
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => saveEdit(message._id)}
                            className="flex items-center gap-1 px-2 py-1 bg-green-600 hover:bg-green-700 text-white text-xs rounded"
                          >
                            <Check className="w-3 h-3" />
                            Save
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="flex items-center gap-1 px-2 py-1 bg-slate-300 hover:bg-slate-400 text-slate-700 text-xs rounded"
                          >
                            <XCircle className="w-3 h-3" />
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="relative group">
                        <div className={`flex items-center gap-2 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                          <div
                            className={`px-4 py-2 rounded-lg ${
                              isOwn
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white text-slate-800 border border-slate-200'
                            }`}
                          >
                            <p className="text-sm whitespace-pre-wrap break-words">
                              {message.messageContent}
                            </p>
                          </div>

                          {/* Edit/Delete Actions (only for own messages) */}
                          {isOwn && (
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              {canEdit && (
                                <button
                                  onClick={() => startEdit(message)}
                                  className="p-1 border border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-700 rounded transition-colors"
                                  title="Edit message"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                onClick={() => handleDelete(message._id)}
                                className="p-1 border border-slate-300 hover:border-red-400 bg-white hover:bg-red-50 text-slate-600 hover:text-red-600 rounded transition-colors"
                                title="Delete message"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white rounded-b-lg">
          <div className="flex items-end gap-2">
            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={isConnected ? "Type a message..." : "Connecting..."}
              disabled={!isConnected || isSending}
              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm resize-none disabled:bg-slate-100 disabled:text-slate-400"
              rows={2}
            />
            <button
              onClick={handleSend}
              disabled={!inputValue.trim() || !isConnected || isSending}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2 self-end"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline text-sm">Send</span>
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Press Enter to send, Shift+Enter for new line
          </p>
        </div>
      </div>

      {/* Play notification sound */}
      <audio id="chat-notification-sound" src="/notification.mp3" preload="auto" />
    </div>
  );
};

export default ChatWindow;
