import React from 'react';
import { MessageCircle } from 'lucide-react';

/**
 * ChatButton Component
 * Floating trigger button with notification badge for unread messages
 * 
 * @param {boolean} hasUnread - Whether there are unread messages
 * @param {number} unreadCount - Number of unread messages
 * @param {function} onClick - Click handler to open chat
 * @param {boolean} isOpen - Whether chat is currently open
 */
const ChatButton = ({ hasUnread = false, unreadCount = 0, onClick, isOpen = false }) => {
  return (
    <button
      onClick={onClick}
      className={`
        relative flex items-center gap-2 px-4 py-2 rounded-lg
        font-medium text-sm transition-all duration-200
        ${isOpen 
          ? 'bg-indigo-600 text-white shadow-lg' 
          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900'
        }
      `}
      aria-label="Open event chat"
      title={hasUnread ? `${unreadCount} unread message${unreadCount !== 1 ? 's' : ''}` : 'Open event chat'}
    >
      <MessageCircle className="w-5 h-5" />
      <span className="hidden sm:inline">Chat</span>
      
      {/* Notification Badge - only show when chat is closed and has unread */}
      {!isOpen && hasUnread && (
        <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[20px] h-5 px-1.5 bg-red-500 text-white text-xs font-bold rounded-full animate-pulse">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </button>
  );
};

export default ChatButton;
