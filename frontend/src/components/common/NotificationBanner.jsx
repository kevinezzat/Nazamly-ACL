import React, { useState, useEffect, useRef } from 'react';
import { FaBell, FaHandshake, FaStore } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { getCurrentUser } from '../../services/authService';
import { useEventNotifications } from '../../hooks/useEventNotifications';
import { useEventReminders } from '../../hooks/useEventReminders';
import { 
  getNotifications, 
  markNotificationAsRead, 
  markAllNotificationsAsRead,
  deleteNotification 
} from '../../services/notificationService';
import {
  getMockNotifications,
  markMockNotificationAsRead,
  markAllMockNotificationsAsRead,
  deleteMockNotification,
  simulateNewEventNotification,
  simulatePaymentApproval,
  simulatePaymentReminder,
  simulatePaymentReceipt,
  simulateOverduePayment,
  simulateQRCodesReady,
  simulateVisitorCheckin,
  simulateEventReminder24h,
  simulateEventReminder1h
} from '../../services/mockNotificationService';

// Toggle between mock and real data for testing
const USE_MOCK_DATA = false; // Using real API

const NotificationBanner = ({ dropdownClassName = "" }) => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  // Use the event notifications hook
  useEventNotifications(USE_MOCK_DATA);
  
  // Use the event reminders hook to auto-check for upcoming events
  const { checkReminders } = useEventReminders(USE_MOCK_DATA);

  // Listen for new notifications and refresh
  useEffect(() => {
    const handleNewNotification = () => {
      setTimeout(loadNotifications, 500); // Small delay to ensure notification is added
    };

    window.addEventListener('eventCreated', handleNewNotification);
    return () => {
      window.removeEventListener('eventCreated', handleNewNotification);
    };
  }, []);

  // Load notifications
  const loadNotifications = async () => {
    setLoading(true);
    const resp = USE_MOCK_DATA 
      ? await getMockNotifications({ limit: 10 })
      : await getNotifications({ limit: 10 });
    if (resp.success) {
      setNotifications(resp.data);
      setUnreadCount(resp.unreadCount);
    }
    setLoading(false);
  };

  // Mark notification as read
  const handleMarkAsRead = async (notificationId) => {
    const resp = USE_MOCK_DATA
      ? await markMockNotificationAsRead(notificationId)
      : await markNotificationAsRead(notificationId);
    if (resp.success) {
      setNotifications(prev => 
        prev.map(notif => 
          notif.id === notificationId ? { ...notif, isRead: true } : notif
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
  };

  // Mark all as read
  const handleMarkAllAsRead = async () => {
    const resp = USE_MOCK_DATA
      ? await markAllMockNotificationsAsRead()
      : await markAllNotificationsAsRead();
    if (resp.success) {
      setNotifications(prev => 
        prev.map(notif => ({ ...notif, isRead: true }))
      );
      setUnreadCount(0);
    }
  };

  // Delete notification
  const handleDeleteNotification = async (notificationId) => {
    const resp = USE_MOCK_DATA
      ? await deleteMockNotification(notificationId)
      : await deleteNotification(notificationId);
    if (resp.success) {
      setNotifications(prev => prev.filter(notif => notif.id !== notificationId));
      // If it was unread, decrease count
      const deletedNotif = notifications.find(n => n.id === notificationId);
      if (deletedNotif && !deletedNotif.isRead) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    }
  };



  // Get notification icon and color based on type
  const getNotificationStyle = (type) => {
    switch (type) {
      case 'workshop_submission':
        return { icon: '📚', color: 'text-purple-400' };
      case 'workshop_rejected':
        return { icon: '❌', color: 'text-red-400' };
      case 'workshop_edits_requested':
        return { icon: '✏️', color: 'text-yellow-400' };
      case 'new_event':
        return { icon: '🎉', color: 'text-primary-400' };
      case 'event_reminder_24h':
        return { icon: '⏰', color: 'text-primary-400' };
      case 'event_reminder_1h':
        return { icon: '🔔', color: 'text-primary-400' };
      case 'event_reminder':
        return { icon: '📅', color: 'text-primary-400' };
      case 'event_cancelled':
        return { icon: '🚫', color: 'text-red-400' };
      case 'registration_confirmed':
        return { icon: '✅', color: 'text-green-400' };
      case 'booth_application_status':
        return { icon: '🏪', color: 'text-blue-400' };
      case 'event_published':
        return { icon: '📢', color: 'text-green-400' };
      case 'payment_reminder':
        return { icon: '💳', color: 'text-primary-400' };
      case 'application_approved':
        return { icon: '✅', color: 'text-primary-400' };
      case 'application_rejected':
        return { icon: '❌', color: 'text-primary-400' };
      case 'payment_overdue':
        return { icon: '⚠️', color: 'text-primary-400' };
      case 'payment_receipt':
        return { icon: '🧾', color: 'text-primary-400' };
      case 'qr_codes_ready':
        return { icon: '📱', color: 'text-primary-400' };
      case 'visitor_checkin':
        return { icon: '✅', color: 'text-primary-400' };
      case 'loyalty_partner_added':
        return { icon: <FaHandshake />, color: 'text-blue-400' };
      case 'vendor_application_pending':
        return { icon: <FaStore />, color: 'text-orange-400' };
      case 'wallet_refund':
        return { icon: '💰', color: 'text-green-400' };
      case 'points_awarded':
        return { icon: '⭐', color: 'text-yellow-400' };
      case 'points_deducted':
        return { icon: '⭐', color: 'text-red-400' };
      default:
        return { icon: '🔔', color: 'text-primary-400' };
    }
  };

  // Format time ago
  const getTimeAgo = (date) => {
    const now = new Date();
    const notifDate = new Date(date);
    const diffMs = now - notifDate;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return notifDate.toLocaleDateString();
  };

  // Close on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (!dropdownRef.current) return;
      if (!dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Load notifications on mount
  useEffect(() => {
    loadNotifications();
    
    // Set up polling for real-time updates (every 30 seconds)
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Notification Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-8 h-8 flex items-center justify-center text-muted hover:text-var transition-colors"
        aria-label={`Notifications (${unreadCount} unread)`}
      >
        <FaBell size={20} />
        
        {/* Unread Badge */}
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-red-500 text-white text-xs rounded-full flex items-center justify-center px-1"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </motion.span>
        )}
      </button>

      {/* Notification Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={`absolute top-full mt-2 w-80 bg-[var(--panel-bg)] border border-[var(--border)] rounded-xl shadow-xl backdrop-blur-lg z-50 ${
              dropdownClassName || "right-0"
            }`}
          >
            {/* Header */}
            <div className="p-4 border-b border-[var(--border)]">
              <div className="flex items-center justify-between">
                <h3 className="text-var font-semibold">Notifications</h3>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    Mark all read
                  </button>
                )}
              </div>
            </div>

            {/* Notification List */}
            <div className="max-h-96 overflow-y-auto">
              {loading ? (
                <div className="p-4 text-center text-muted">
                  Loading notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center text-muted">
                  <FaBell size={32} className="mx-auto mb-2 opacity-50" />
                  <p>No notifications yet</p>
                </div>
              ) : (
                <div className="py-2">
                  {notifications.map((notification) => {
                    const style = getNotificationStyle(notification.type);
                    return (
                      <div
                        key={notification.id}
                        className={`relative p-3 mx-2 mb-2 rounded-lg transition-colors cursor-pointer ${
                          !notification.isRead 
                            ? 'bg-primary-500/10 border border-primary-500/20' 
                            : 'bg-[var(--card-bg)] hover:opacity-90'
                        }`}
                        onClick={() => {
                          // Mark as read when clicked
                          if (!notification.isRead) {
                            handleMarkAsRead(notification.id);
                          }
                          
                          // Handle workshop notifications
                          if (notification.type.includes('workshop')) {
                            // Check user role to determine navigation
                            const currentUser = getCurrentUser();
                            if (currentUser.role === 'EventOffice') {
                              // Navigate to workshop requests page for Events Office users
                              navigate('/eventsoffice/requests');
                            } else if (currentUser.role === 'Professor') {
                              // Navigate to professor workshops page for professors
                              navigate('/professor/workshops');
                            } else {
                              // Navigate to general notifications for other users
                              navigate(`/notifications?id=${notification.id}`, {
                                state: { selectedNotification: notification }
                              });
                            }
                            setIsOpen(false);
                            return;
                          }

                          // Handle loyalty partner notifications
                          if (notification.type === 'loyalty_partner_added') {
                            navigate('/loyalty/partners');
                            setIsOpen(false);
                            return;
                          }

                          // Handle vendor application notifications
                          if (notification.type === 'vendor_application_pending') {
                            const currentUser = getCurrentUser();
                            const isBazaar = !!notification.relatedEvent;
                            
                            if (currentUser.role === 'EventOffice') {
                              navigate(isBazaar ? '/eventsoffice/bazaars' : '/eventsoffice/booths');
                            } else if (currentUser.role === 'Admin') {
                              navigate(isBazaar ? '/admin/bazaars' : '/admin/booths');
                            }
                            setIsOpen(false);
                            return;
                          }
                          
                          // Navigate to notifications page with specific notification data for other notifications
                          navigate(`/notifications?id=${notification.id}`, {
                            state: { selectedNotification: notification }
                          });
                          setIsOpen(false);
                        }}
                      >
                        <div className="flex items-start gap-3">
                          {/* Icon */}
                          <div className="flex-shrink-0 text-lg">
                            {style.icon}
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-primary-400">
                              {notification.title}
                            </p>
                            <p className="text-sm text-muted mt-1 line-clamp-2">
                              {notification.message}
                            </p>
                            
                            {/* Event Details for event and workshop notifications */}
                            {(notification.type === 'new_event' || notification.type.includes('workshop')) && notification.relatedEvent && (
                              <div className="mt-2 p-2 bg-[var(--bg)] rounded border border-[var(--border)]">
                                <div className="text-xs text-muted mb-1">Event Details:</div>
                                <div className="text-xs">
                                  <span className="text-primary-400 font-medium">{notification.relatedEvent.type}</span>
                                  {notification.relatedEvent.startDate && (
                                    <span className="text-muted ml-2">
                                      • {new Date(notification.relatedEvent.startDate).toLocaleDateString()}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                            
                            <p className="text-xs text-muted mt-2">
                              {getTimeAgo(notification.createdAt)}
                            </p>
                          </div>

                          {/* Actions */}
                          <div className="flex-shrink-0 flex items-center gap-1">
                            {!notification.isRead && (
                              <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteNotification(notification.id);
                              }}
                              className="p-1 text-muted hover:text-red-400 transition-colors"
                              aria-label="Delete notification"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>



            {/* Footer */}
            {notifications.length > 0 && (
              <div className="p-3 border-t border-[var(--border)]">
                <button
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/notifications');
                  }}
                  className="w-full text-center text-sm text-blue-400 hover:text-blue-300 transition-colors"
                >
                  View all notifications
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationBanner;