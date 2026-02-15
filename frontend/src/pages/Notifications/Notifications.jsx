import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBell, FaCheck, FaTrash, FaArrowLeft, FaClock, FaCalendarAlt, FaHandshake, FaStore } from 'react-icons/fa';
import { getCurrentUser } from '../../services/authService';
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
  deleteMockNotification
} from '../../services/mockNotificationService';
import { useEventNotifications } from '../../hooks/useEventNotifications';
import { useEventReminders } from '../../hooks/useEventReminders';

// Toggle between mock and real data for testing
const USE_MOCK_DATA = false; // Using real API

const Notifications = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [filter, setFilter] = useState('all'); // all, unread, read
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [unreadCount, setUnreadCount] = useState(0);

  // Use notification hooks
  useEventNotifications(USE_MOCK_DATA);
  useEventReminders(USE_MOCK_DATA);

  // Load notifications
  const loadNotifications = async (pageNum = 1) => {
    setLoading(true);
    try {
      const params = {
        page: pageNum,
        limit: 20,
        unreadOnly: filter === 'unread',
        type: typeFilter !== 'all' ? typeFilter : null
      };

      const resp = USE_MOCK_DATA
        ? await getMockNotifications(params)
        : await getNotifications(params);

      if (resp.success) {
        const notificationData = resp.data || [];
        
        setNotifications(notificationData);
        setUnreadCount(resp.unreadCount || 0);
        setTotalPages(Math.ceil((resp.pagination?.total || 0) / 20));
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
      setNotifications([]);
      setUnreadCount(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  // Check for notification data in navigation state (immediate display)
  useEffect(() => {
    if (location.state?.selectedNotification) {
      setSelectedNotification(location.state.selectedNotification);
    }
  }, [location.state]);

  // Check for specific notification ID in URL (fallback)
  useEffect(() => {
    const notificationId = searchParams.get('id');
    if (notificationId && notifications.length > 0 && !selectedNotification) {
      const notification = notifications.find(n => n.id === notificationId);
      if (notification) {
        setSelectedNotification(notification);
        // Mark as read if unread
        if (!notification.isRead) {
          handleMarkAsRead(notificationId);
        }
      }
    }
  }, [searchParams, notifications, selectedNotification]);

  // Removed sync effect as it was causing selection issues

  // Removed debug effects for production

  // Load notifications on mount and filter/page changes
  useEffect(() => {
    // Clear selected notification when changing pages/filters to prevent stale selections
    setSelectedNotification(null);
    loadNotifications(page);
  }, [filter, typeFilter, page]);

  // Reset page to 1 when filters change
  useEffect(() => {
    if (page !== 1) {
      setPage(1);
    } else {
      loadNotifications(1);
    }
  }, [filter, typeFilter]);

  // Mark notification as read
  const handleMarkAsRead = async (notificationId) => {
    try {
      console.log('📖 Marking notification as read:', notificationId);
      
      const resp = USE_MOCK_DATA
        ? await markMockNotificationAsRead(notificationId)
        : await markNotificationAsRead(notificationId);

      if (resp.success) {
        console.log('✅ Mark as read successful, updating notifications array');
        setNotifications(prev => {
          const updated = prev.map(notif =>
            notif.id === notificationId ? { ...notif, isRead: true } : notif
          );
          console.log('📝 Array updated, total notifications:', updated.length);
          return updated;
        });
        setUnreadCount(prev => Math.max(0, prev - 1));
      } else {
        console.log('❌ Mark as read failed');
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // Mark all as read
  const handleMarkAllAsRead = async () => {
    try {
      const resp = USE_MOCK_DATA
        ? await markAllMockNotificationsAsRead()
        : await markAllNotificationsAsRead();

      if (resp.success) {
        setNotifications(prev => prev.map(notif => ({ ...notif, isRead: true })));
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  // Delete notification
  const handleDeleteNotification = async (notificationId) => {
    try {
      const resp = USE_MOCK_DATA
        ? await deleteMockNotification(notificationId)
        : await deleteNotification(notificationId);

      if (resp.success) {
        const deletedNotif = notifications.find(n => n.id === notificationId);
        setNotifications(prev => prev.filter(notif => notif.id !== notificationId));
        if (deletedNotif && !deletedNotif.isRead) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }
        // Close detail view if deleted notification was selected
        if (selectedNotification?.id === notificationId) {
          setSelectedNotification(null);
        }
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  // Get notification style
  const getNotificationStyle = (type) => {
    switch (type) {
      case 'workshop_submission':
        return { icon: '📚', color: 'text-purple-400', bgColor: 'bg-purple-900/20', borderColor: 'border-purple-500/30' };
      case 'workshop_rejected':
        return { icon: '❌', color: 'text-red-400', bgColor: 'bg-red-900/20', borderColor: 'border-red-500/30' };
      case 'workshop_edits_requested':
        return { icon: '✏️', color: 'text-yellow-400', bgColor: 'bg-yellow-900/20', borderColor: 'border-yellow-500/30' };
      case 'new_event':
        return { icon: '🎉', color: 'text-primary-400', bgColor: 'bg-primary-900/20', borderColor: 'border-primary-500/30' };
      case 'event_reminder_24h':
        return { icon: '⏰', color: 'text-primary-400', bgColor: 'bg-primary-900/20', borderColor: 'border-primary-500/30' };
      case 'event_reminder_1h':
        return { icon: '🔔', color: 'text-primary-400', bgColor: 'bg-primary-900/20', borderColor: 'border-primary-500/30' };
      case 'event_reminder':
        return { icon: '📅', color: 'text-primary-400', bgColor: 'bg-primary-900/20', borderColor: 'border-primary-500/30' };
      case 'event_cancelled':
        return { icon: '🚫', color: 'text-red-400', bgColor: 'bg-red-900/20', borderColor: 'border-red-500/30' };
      case 'registration_confirmed':
        return { icon: '✅', color: 'text-green-400', bgColor: 'bg-green-900/20', borderColor: 'border-green-500/30' };
      case 'booth_application_status':
        return { icon: '🏪', color: 'text-blue-400', bgColor: 'bg-blue-900/20', borderColor: 'border-blue-500/30' };
      case 'event_published':
        return { icon: '📢', color: 'text-green-400', bgColor: 'bg-green-900/20', borderColor: 'border-green-500/30' };
      case 'payment_reminder':
        return { icon: '💳', color: 'text-primary-400', bgColor: 'bg-primary-900/20', borderColor: 'border-primary-500/30' };
      case 'application_approved':
        return { icon: '✅', color: 'text-primary-400', bgColor: 'bg-primary-900/20', borderColor: 'border-primary-500/30' };
      case 'application_rejected':
        return { icon: '❌', color: 'text-primary-400', bgColor: 'bg-primary-900/20', borderColor: 'border-primary-500/30' };
      case 'payment_overdue':
        return { icon: '⚠️', color: 'text-primary-400', bgColor: 'bg-primary-900/20', borderColor: 'border-primary-500/30' };
      case 'payment_receipt':
        return { icon: '🧾', color: 'text-primary-400', bgColor: 'bg-primary-900/20', borderColor: 'border-primary-500/30' };
      case 'qr_codes_ready':
        return { icon: '📱', color: 'text-primary-400', bgColor: 'bg-primary-900/20', borderColor: 'border-primary-500/30' };
      case 'visitor_checkin':
        return { icon: '✅', color: 'text-primary-400', bgColor: 'bg-primary-900/20', borderColor: 'border-primary-500/30' };
      case 'loyalty_partner_added':
        return { icon: <FaHandshake />, color: 'text-blue-400', bgColor: 'bg-blue-900/20', borderColor: 'border-blue-500/30' };
      case 'vendor_application_pending':
        return { icon: <FaStore />, color: 'text-orange-400', bgColor: 'bg-orange-900/20', borderColor: 'border-orange-500/30' };
      case 'wallet_refund':
        return { icon: '💰', color: 'text-green-400', bgColor: 'bg-green-900/20', borderColor: 'border-green-500/30' };
      case 'points_awarded':
        return { icon: '⭐', color: 'text-yellow-400', bgColor: 'bg-yellow-900/20', borderColor: 'border-yellow-500/30' };
      case 'points_deducted':
        return { icon: '⭐', color: 'text-red-400', bgColor: 'bg-red-900/20', borderColor: 'border-red-500/30' };
      default:
        return { icon: '🔔', color: 'text-primary-400', bgColor: 'bg-primary-900/20', borderColor: 'border-primary-500/30' };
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

  // Notifications are already filtered by the service, so we use them directly
  const filteredNotifications = notifications;

  const getTypeDisplayName = (type) => {
    switch (type) {
      case 'workshop_submission': return 'Workshop Submission';
      case 'workshop_rejected': return 'Workshop Rejection';
      case 'workshop_edits_requested': return 'Workshop Edit Request';
      case 'new_event': return 'New Events';
      case 'event_reminder_24h': return '24h Reminders';
      case 'loyalty_partner_added': return 'Loyalty Partner';
      case 'vendor_application_pending': return 'Vendor Application';
      case 'event_reminder_1h': return '1h Reminders';
      case 'event_reminder': return 'Event Reminders';
      case 'event_cancelled': return 'Event Cancellation';
      case 'registration_confirmed': return 'Registration Confirmation';
      case 'booth_application_status': return 'Booth Application';
      case 'event_published': return 'Event Publication';
      case 'payment_reminder': return 'Payment Reminders';
      case 'application_approved': return 'Approvals';
      case 'application_rejected': return 'Rejections';
      case 'payment_overdue': return 'Overdue Payments';
      case 'payment_receipt': return 'Payment Receipts';
      case 'qr_codes_ready': return 'QR Codes';
      case 'visitor_checkin': return 'Visitor Check-ins';
      case 'wallet_refund': return 'Wallet Refund';
      case 'points_awarded': return 'Points Awarded';
      case 'points_deducted': return 'Points Deducted';
      default: return 'All Types';
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 px-3 py-2 bg-[var(--card-bg)] border border-[var(--border)] hover:opacity-80 rounded-lg transition-colors text-var"
            >
              <FaArrowLeft size={16} />
              Back
            </button>
            <div>
              <h1 className="text-3xl font-bold text-var flex items-center gap-3">
                <FaBell className="text-primary-500" />
                Notifications
              </h1>
              <p className="text-muted mt-1">
                {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up!'}
              </p>
            </div>
          </div>
          
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-500 rounded-lg transition-colors text-white"
            >
              <FaCheck size={16} />
              Mark All Read
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filter === 'all'
                  ? 'bg-primary-600 text-white'
                  : 'bg-[var(--card-bg)] border border-[var(--border)] text-muted hover:text-var'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filter === 'unread'
                  ? 'bg-primary-600 text-white'
                  : 'bg-[var(--card-bg)] border border-[var(--border)] text-muted hover:text-var'
              }`}
            >
              Unread ({unreadCount})
            </button>
            <button
              onClick={() => setFilter('read')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filter === 'read'
                  ? 'bg-primary-600 text-white'
                  : 'bg-[var(--card-bg)] border border-[var(--border)] text-muted hover:text-var'
              }`}
            >
              Read
            </button>
          </div>
          
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-4 py-2 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg text-var focus:outline-none focus:border-primary-400"
          >
            <option value="all" className="bg-[var(--card-bg)] text-var">All Types</option>
            <option value="workshop_submission" className="bg-[var(--card-bg)] text-purple-400">Workshop Submissions</option>
            <option value="workshop_rejected" className="bg-[var(--card-bg)] text-red-400">Workshop Rejections</option>
            <option value="workshop_edits_requested" className="bg-[var(--card-bg)] text-yellow-400">Workshop Edit Requests</option>
            <option value="new_event" className="bg-[var(--card-bg)] text-indigo-400">New Events</option>
            <option value="event_reminder_24h" className="bg-[var(--card-bg)] text-orange-400">24h Reminders</option>
            <option value="event_reminder_1h" className="bg-[var(--card-bg)] text-red-400">1h Reminders</option>
            <option value="event_reminder" className="bg-[var(--card-bg)] text-blue-400">Event Reminders</option>
            <option value="event_cancelled" className="bg-[var(--card-bg)] text-red-400">Event Cancellations</option>
            <option value="registration_confirmed" className="bg-[var(--card-bg)] text-green-400">Registration Confirmations</option>
            <option value="booth_application_status" className="bg-[var(--card-bg)] text-blue-400">Booth Applications</option>
            <option value="event_published" className="bg-[var(--card-bg)] text-green-400">Event Publications</option>
            <option value="payment_reminder" className="bg-[var(--card-bg)] text-yellow-400">Payment Reminders</option>
            <option value="application_approved" className="bg-[var(--card-bg)] text-green-400">Approvals</option>
            <option value="application_rejected" className="bg-[var(--card-bg)] text-red-400">Rejections</option>
            <option value="payment_overdue" className="bg-[var(--card-bg)] text-red-500">Overdue Payments</option>
            <option value="payment_receipt" className="bg-[var(--card-bg)] text-green-400">Payment Receipts</option>
            <option value="qr_codes_ready" className="bg-[var(--card-bg)] text-blue-400">QR Codes Ready</option>
            <option value="visitor_checkin" className="bg-[var(--card-bg)] text-purple-400">Visitor Check-ins</option>
            <option value="loyalty_partner_added" className="bg-[var(--card-bg)] text-blue-400">Loyalty Partners</option>
            <option value="vendor_application_pending" className="bg-[var(--card-bg)] text-orange-400">Vendor Applications</option>
            <option value="wallet_refund" className="bg-[var(--card-bg)] text-green-400">Wallet Refunds</option>
            <option value="points_awarded" className="bg-[var(--card-bg)] text-yellow-400">Points Awarded</option>
            <option value="points_deducted" className="bg-[var(--card-bg)] text-red-400">Points Deducted</option>
          </select>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Notifications List */}
          <div className="lg:col-span-2">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-400 mx-auto mb-4"></div>
                <p className="text-muted">Loading notifications...</p>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="text-center py-12">
                <FaBell size={48} className="mx-auto mb-4 text-muted opacity-50" />
                <p className="text-muted text-lg">No notifications found</p>
                <p className="text-muted text-sm mt-2">
                  {filter === 'unread' ? 'All notifications are read' : 'Check back later for updates'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence>
                  {filteredNotifications.map((notification, index) => {
                    const style = getNotificationStyle(notification.type);
                    const isSelected = selectedNotification?.id && selectedNotification.id.toString() === notification.id.toString();
                    
                    return (
                      <motion.div
                        key={notification.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -100 }}
                        transition={{ duration: 0.2 }}
                        className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                          !notification.isRead
                            ? `${style.bgColor} ${style.borderColor}` 
                            : 'bg-[var(--card-bg)] border-[var(--border)] hover:opacity-90'
                        } ${
                          isSelected
                            ? 'ring-2 ring-primary-400'
                            : ''
                        }`}
                        onClick={(e) => {
                          // Only handle clicks on the main card, not on buttons
                          if (e.target.closest('button')) {
                            console.log('Click ignored - clicked on button');
                            return;
                          }
                          
                          e.stopPropagation();
                          
                          console.log('🔥 NOTIFICATION CLICKED:');
                          console.log('  - Notification ID:', notification.id);
                          console.log('  - Notification Title:', notification.title);
                          console.log('  - Array Index:', index);
                          console.log('  - Previously Selected ID:', selectedNotification?.id);
                          
                          // Handle workshop notifications navigation
                          if (notification.type.includes('workshop')) {
                            // Mark as read first
                            if (!notification.isRead) {
                              handleMarkAsRead(notification.id);
                            }
                            // Check user role to determine navigation
                            const currentUser = getCurrentUser();
                            if (currentUser.role === 'EventOffice') {
                              navigate('/eventsoffice/requests');
                            } else if (currentUser.role === 'Professor') {
                              navigate('/professor/workshops');
                            }
                            return;
                          }
                          
                          // Simple, direct selection - use the notification from the current render
                          setSelectedNotification(notification);
                          console.log('  - Set as selected:', notification.id);
                          
                          // Mark as read if unread
                          if (!notification.isRead) {
                            console.log('  - Marking as read:', notification.id);
                            handleMarkAsRead(notification.id);
                          }
                        }}
                      >
                        <div className="flex items-start gap-3">
                          {/* Icon */}
                          <div className="flex-shrink-0 text-2xl">
                            {style.icon}
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className={`font-medium ${style.color} text-sm`}>
                                {notification.title}
                              </h3>
                              <div className="flex items-center gap-2">
                                {!notification.isRead && (
                                  <div className="w-2 h-2 bg-primary-400 rounded-full flex-shrink-0"></div>
                                )}
                                <span className="text-xs text-muted flex-shrink-0">
                                  {getTimeAgo(notification.createdAt)}
                                </span>
                              </div>
                            </div>
                            <p className="text-muted text-sm mt-1 line-clamp-2">
                              {notification.message}
                            </p>
                            
                            {/* Event Details for event and workshop notifications */}
                            {(notification.type.includes('event') || notification.type.includes('workshop') || notification.type === 'new_event') && notification.relatedEvent && (
                              <div className="mt-2 p-2 bg-[var(--bg)] rounded border border-[var(--border)]">
                                <div className="text-xs text-muted mb-1">Event Details:</div>
                                <div className="text-xs flex items-center gap-4">
                                  <span className="text-indigo-400 font-medium">
                                    {notification.relatedEvent.type}
                                  </span>
                                  {notification.relatedEvent.startDate && (
                                    <span className="text-muted flex items-center gap-1">
                                      <FaCalendarAlt size={10} />
                                      {new Date(notification.relatedEvent.startDate).toLocaleDateString()}
                                    </span>
                                  )}
                                  {notification.relatedEvent.location && (
                                    <span className="text-muted">
                                      📍 {notification.relatedEvent.location}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-1">
                            {!notification.isRead && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMarkAsRead(notification.id);
                                }}
                                className="p-1 text-muted hover:text-primary-400 transition-colors"
                                title="Mark as read"
                              >
                                <FaCheck size={14} />
                              </button>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteNotification(notification.id);
                              }}
                              className="p-1 text-muted hover:text-red-400 transition-colors"
                              title="Delete notification"
                            >
                              <FaTrash size={12} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-3 mt-8">
                    <button
                      onClick={() => {
                        setPage(p => Math.max(1, p - 1));
                        // Scroll to top of notifications list
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      disabled={page === 1}
                      className="px-4 py-2 rounded bg-[var(--card-bg)] border border-[var(--border)] text-var disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-80 transition-colors"
                    >
                      Previous
                    </button>
                    <span className="text-muted text-sm">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      onClick={() => {
                        setPage(p => Math.min(totalPages, p + 1));
                        // Scroll to top of notifications list
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      disabled={page === totalPages}
                      className="px-4 py-2 rounded bg-[var(--card-bg)] border border-[var(--border)] text-var disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-80 transition-colors"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notification Detail Panel */}
          <div className="lg:col-span-1">
            {selectedNotification ? (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="sticky top-8 bg-[var(--panel-bg)] border border-[var(--border)] rounded-lg p-6"
              >
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-lg font-semibold text-var">Notification Details</h3>
                  <button
                    onClick={() => setSelectedNotification(null)}
                    className="text-muted hover:text-var"
                  >
                    ×
                  </button>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-2xl">
                        {getNotificationStyle(selectedNotification.type).icon}
                      </span>
                      <span className={`text-sm font-medium ${
                        getNotificationStyle(selectedNotification.type).color
                      }`}>
                        {getTypeDisplayName(selectedNotification.type)}
                      </span>
                    </div>
                    <h4 className="text-var font-medium mb-2">
                      {selectedNotification.title}
                    </h4>
                    <p className="text-muted text-sm leading-relaxed">
                      {selectedNotification.message}
                    </p>
                  </div>
                  
                  <div className="pt-4 border-t border-[var(--border)]">
                    <div className="flex items-center gap-2 text-xs text-muted mb-2">
                      <FaClock size={10} />
                      <span>Received {getTimeAgo(selectedNotification.createdAt)}</span>
                    </div>
                    <div className="text-xs text-muted">
                      {new Date(selectedNotification.createdAt).toLocaleString()}
                    </div>
                  </div>
                  
                  {/* Event Details */}
                  {selectedNotification.relatedEvent && (
                    <div className="pt-4 border-t border-[var(--border)]">
                      <h5 className="text-sm font-medium text-var mb-2">Related Event</h5>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-muted">Title:</span>
                          <span className="text-var">{selectedNotification.relatedEvent.title}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted">Type:</span>
                          <span className="text-indigo-400">{selectedNotification.relatedEvent.type}</span>
                        </div>
                        {selectedNotification.relatedEvent.startDate && (
                          <div className="flex items-center justify-between">
                            <span className="text-muted">Date:</span>
                            <span className="text-var">
                              {new Date(selectedNotification.relatedEvent.startDate).toLocaleDateString()}
                            </span>
                          </div>
                        )}
                        {selectedNotification.relatedEvent.location && (
                          <div className="flex items-center justify-between">
                            <span className="text-muted">Location:</span>
                            <span className="text-var">{selectedNotification.relatedEvent.location}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* Actions */}
                  <div className="pt-4 border-t border-[var(--border)] space-y-2">
                    {!selectedNotification.isRead && (
                      <button
                        onClick={() => handleMarkAsRead(selectedNotification.id)}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-500 rounded-lg transition-colors text-white"
                      >
                        <FaCheck size={14} />
                        Mark as Read
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteNotification(selectedNotification.id)}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded-lg transition-colors text-red-300"
                    >
                      <FaTrash size={12} />
                      Delete Notification
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="sticky top-8 bg-[var(--panel-bg)] border border-[var(--border)] rounded-lg p-6 text-center">
                <FaBell size={32} className="mx-auto mb-4 text-muted opacity-50" />
                <p className="text-muted">Select a notification to view details</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Notifications;