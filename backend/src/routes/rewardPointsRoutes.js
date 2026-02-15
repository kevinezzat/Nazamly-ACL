import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import {
  getBalance,
  getHistory,
  getStats,
  redeemPoints,
  awardPoints,
  processStartedSessions
} from '../controllers/rewardPointsController.js';

const router = express.Router();

// Debug log
console.log('🔧 Reward Points Routes loaded - Student role IS included in authorization');

/**
 * @route   GET /reward-points/balance
 * @desc    Get user's reward points balance and tier
 * @access  Private (Student, Staff, TA, Professor)
 */
router.get(
  '/balance',
  authenticate,
  authorize('Student', 'Staff', 'TA', 'Professor'),
  getBalance
);

/**
 * @route   GET /reward-points/history
 * @desc    Get user's reward points transaction history
 * @access  Private (Student, Staff, TA, Professor)
 * @query   page, limit, type (earn/redeem), category, startDate, endDate
 */
router.get(
  '/history',
  authenticate,
  authorize('Student', 'Staff', 'TA', 'Professor'),
  getHistory
);

/**
 * @route   GET /reward-points/stats
 * @desc    Get user's reward points statistics
 * @access  Private (Student, Staff, TA, Professor)
 */
router.get(
  '/stats',
  authenticate,
  authorize('Student', 'Staff', 'TA', 'Professor'),
  getStats
);

/**
 * @route   POST /reward-points/redeem
 * @desc    Redeem reward points for wallet credit, discounts, or rewards
 * @access  Private (Student, Staff, TA, Professor)
 * @body    { points, redemptionType, description? }
 */
router.post(
  '/redeem',
  authenticate,
  authorize('Student', 'Staff', 'TA', 'Professor'),
  redeemPoints
);

/**
 * @route   POST /reward-points/admin/award
 * @desc    Admin manually award points to a user
 * @access  Private (Admin only)
 * @body    { userId, points, category, description }
 */
router.post(
  '/admin/award',
  authenticate,
  authorize('Admin'),
  awardPoints
);

/**
 * @route   POST /reward-points/admin/process-started-sessions
 * @desc    Admin manually trigger point awarding for started sessions
 * @access  Private (Admin only)
 */
router.post(
  '/admin/process-started-sessions',
  authenticate,
  authorize('Admin'),
  processStartedSessions
);

export default router;
