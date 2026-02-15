import express from 'express';
import { 
  getMyNotificationsHandler, 
  getUnreadCountHandler, 
  markNotificationAsReadHandler, 
  markAllNotificationsAsReadHandler, 
  deleteNotificationHandler,
  deleteAllNotificationsHandler
} from '../controllers/notificationController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

// All notification routes require authentication
router.use(authenticate);

// GET /api/notifications - Get user's notifications (paginated)
router.get('/', getMyNotificationsHandler);

// GET /api/notifications/unread-count - Get count of unread notifications
router.get('/unread-count', getUnreadCountHandler);

// PATCH /api/notifications/read-all - Mark all notifications as read
router.patch('/read-all', markAllNotificationsAsReadHandler);

// PATCH /api/notifications/:id/read - Mark specific notification as read
router.patch('/:id/read', markNotificationAsReadHandler);

// DELETE /api/notifications - Delete all notifications
router.delete('/', deleteAllNotificationsHandler);

// DELETE /api/notifications/:id - Delete specific notification
router.delete('/:id', deleteNotificationHandler);

export default router;
