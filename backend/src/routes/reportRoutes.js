import express from 'express';
import { getAttendanceReportHandler, getEventAttendanceReportHandler, getSalesReportHandler } from '../controllers/reportController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

// Validate :eventId parameter
router.param('eventId', (req, res, next, id) => {
  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return res.status(400).json({ message: 'Invalid event id' });
  }
  next();
});

// GET /api/reports/attendance - Get attendance report for all events (Req 52 & 53)
router.get('/attendance', authenticate, authorize(ROLES.EVENT_OFFICE, ROLES.ADMIN), getAttendanceReportHandler);

// GET /api/reports/attendance/:eventId - Get detailed attendance report for single event
router.get('/attendance/:eventId', authenticate, authorize(ROLES.EVENT_OFFICE, ROLES.ADMIN), getEventAttendanceReportHandler);

// GET /api/reports/sales - Get sales/revenue report for all paid events (Req 54 & 55)
router.get('/sales', authenticate, authorize(ROLES.EVENT_OFFICE, ROLES.ADMIN), getSalesReportHandler);

export default router;
