import * as notificationService from '../services/notificationService.js';
import Joi from 'joi';
import cron from 'node-cron';

/**
 * Get notifications for the authenticated user
 * GET /api/notifications
 * Query params: page, limit, unreadOnly
 */
export const getMyNotificationsHandler = async (req, res) => {
  try {
    const userId = req.user._id?.toString() || req.user.id;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Validate query parameters
    const schema = Joi.object({
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(100).default(20),
      unreadOnly: Joi.boolean().default(false),
      type: Joi.string().optional().allow(null)
    });

    const { error, value } = schema.validate(req.query);
    if (error) {
      return res.status(400).json({ 
        message: 'Invalid query parameters',
        errors: error.details.map(d => d.message)
      });
    }

    const result = await notificationService.getUserNotifications(userId, value);

    res.status(200).json({
      message: 'Notifications retrieved successfully',
      data: result.notifications,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Server error while fetching notifications' });
  }
};

/**
 * Get unread notification count
 * GET /api/notifications/unread-count
 */
export const getUnreadCountHandler = async (req, res) => {
  try {
    const userId = req.user._id?.toString() || req.user.id;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const count = await notificationService.getUnreadCount(userId);

    res.status(200).json({
      unreadCount: count
    });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ message: 'Server error while fetching unread count' });
  }
};

/**
 * Mark a notification as read
 * PATCH /api/notifications/:id/read
 */
export const markNotificationAsReadHandler = async (req, res) => {
  try {
    const userId = req.user._id?.toString() || req.user.id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Validate notification ID
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({ message: 'Invalid notification ID' });
    }

    const notification = await notificationService.markAsRead(id, userId);

    res.status(200).json({
      message: 'Notification marked as read',
      notification
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    
    if (error.statusCode === 404) {
      return res.status(404).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error while updating notification' });
  }
};

/**
 * Mark all notifications as read
 * PATCH /api/notifications/read-all
 */
export const markAllNotificationsAsReadHandler = async (req, res) => {
  try {
    const userId = req.user._id?.toString() || req.user.id;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const result = await notificationService.markAllAsRead(userId);

    res.status(200).json({
      message: 'All notifications marked as read',
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ message: 'Server error while updating notifications' });
  }
};

/**
 * Delete a notification
 * DELETE /api/notifications/:id
 */
export const deleteNotificationHandler = async (req, res) => {
  try {
    const userId = req.user._id?.toString() || req.user.id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Validate notification ID
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({ message: 'Invalid notification ID' });
    }

    await notificationService.deleteNotification(id, userId);

    res.status(200).json({
      message: 'Notification deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting notification:', error);
    
    if (error.statusCode === 404) {
      return res.status(404).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error while deleting notification' });
  }
};

/**
 * Delete all notifications
 * DELETE /api/notifications
 */
export const deleteAllNotificationsHandler = async (req, res) => {
  try {
    const userId = req.user._id?.toString() || req.user.id;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const result = await notificationService.deleteAllNotifications(userId);

    res.status(200).json({
      message: 'All notifications deleted successfully',
      deletedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Error deleting all notifications:', error);
    res.status(500).json({ message: 'Server error while deleting notifications' });
  }
};

/**
 * Initialize event reminder cron jobs
 * Call this once when the server starts
 * Sends reminders exactly 24 hours and 1 hour before events start
 */
export const initEventReminderJobs = () => {
  console.log('🕒 Initializing event reminder cron jobs...');

  // 24-hour before reminder - Check every 15 minutes for events starting in 24 hours
  // This catches events at the right time regardless of when they were created
  cron.schedule('*/15 * * * *', async () => {
    console.log('\n⏰ Running 24-hour event reminder job...');
    try {
      const count = await notificationService.sendEventReminders(24);
      if (count > 0) {
        console.log(`✅ 24-hour reminder job completed: ${count} notifications sent\n`);
      }
    } catch (error) {
      console.error('❌ Error in 24-hour reminder job:', error);
    }
  });

  // 1-hour before reminder - Check every 5 minutes for events starting in 1 hour
  // More frequent checks for the closer reminder
  cron.schedule('*/5 * * * *', async () => {
    console.log('\n⏰ Running 1-hour event reminder job...');
    try {
      const count = await notificationService.sendEventReminders(1);
      if (count > 0) {
        console.log(`✅ 1-hour reminder job completed: ${count} notifications sent\n`);
      }
    } catch (error) {
      console.error('❌ Error in 1-hour reminder job:', error);
    }
  });

  console.log('✅ Event reminder cron jobs initialized:');
  console.log('   - 24-hour reminders: Every 15 minutes (catches events starting in ~24 hours)');
  console.log('   - 1-hour reminders: Every 5 minutes (catches events starting in ~1 hour)');
};
