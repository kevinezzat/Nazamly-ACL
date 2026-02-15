import {
  getUserRewardPoints,
  getUserRewardPointsHistory,
  getUserRewardPointsStats,
  redeemUserPoints,
  adminAwardPoints,
  awardPointsForAllStartedSessions
} from '../services/rewardPointsService.js';
import {
  getHistorySchema,
  redeemPointsSchema,
  awardPointsSchema
} from '../validators/rewardPointsValidator.js';
import { ROLE_VALUES } from '../constants/roles.js';

/**
 * Get user's reward points balance
 * @route GET /reward-points/balance
 * @access Private (Student, TA, Professor)
 */
export const getBalance = async (req, res) => {
  try {
    const userId = req.user._id;
    const result = await getUserRewardPoints(userId);

    res.status(200).json({
      success: true,
      ...result,
      message: 'Reward points balance retrieved successfully'
    });
  } catch (error) {
    console.error('Error getting reward points balance:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve reward points balance'
    });
  }
};

/**
 * Get user's reward points transaction history
 * @route GET /reward-points/history
 * @access Private (Student, TA, Professor)
 */
export const getHistory = async (req, res) => {
  try {
    // Validate query parameters
    const { error } = getHistorySchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    const userId = req.user._id;
    const filters = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 10,
      type: req.query.type || '',
      category: req.query.category || '',
      startDate: req.query.startDate,
      endDate: req.query.endDate
    };

    const result = await getUserRewardPointsHistory(userId, filters);

    res.status(200).json({
      success: true,
      transactions: result.transactions,
      pagination: result.pagination,
      message: 'Transaction history retrieved successfully'
    });
  } catch (error) {
    console.error('Error getting reward points history:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve transaction history'
    });
  }
};

/**
 * Get user's reward points statistics
 * @route GET /reward-points/stats
 * @access Private (Student, TA, Professor)
 */
export const getStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const stats = await getUserRewardPointsStats(userId);

    res.status(200).json({
      success: true,
      stats,
      message: 'Statistics retrieved successfully'
    });
  } catch (error) {
    console.error('Error getting reward points stats:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve statistics'
    });
  }
};

/**
 * Redeem reward points
 * @route POST /reward-points/redeem
 * @access Private (Student, TA, Professor)
 */
export const redeemPoints = async (req, res) => {
  try {
    // Validate request body
    const { error } = redeemPointsSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    const userId = req.user._id;
    const { points, redemptionType, description } = req.body;

    const result = await redeemUserPoints(userId, points, redemptionType, description);

    res.status(200).json({
      success: true,
      points: result.points,
      tier: result.tier,
      redemptionValue: result.redemptionValue,
      redemptionType: result.redemptionType,
      transaction: result.transaction,
      message: `Successfully redeemed ${points} points`
    });
  } catch (error) {
    console.error('Error redeeming points:', error);
    
    const statusCode = error.message.includes('Insufficient points') || 
                       error.message.includes('Minimum') 
      ? 400 
      : 500;

    res.status(statusCode).json({
      success: false,
      message: error.message || 'Failed to redeem points'
    });
  }
};

/**
 * Admin: Manually award points to a user
 * @route POST /reward-points/admin/award
 * @access Private (Admin only)
 */
export const awardPoints = async (req, res) => {
  try {
    // Validate request body
    const { error } = awardPointsSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    const { userId, points, category, description } = req.body;

    const result = await adminAwardPoints(userId, points, { category, description });

    res.status(200).json({
      success: true,
      points: result.points,
      tier: result.tier,
      transaction: result.transaction,
      message: `Successfully awarded ${points} points to user`
    });
  } catch (error) {
    console.error('Error awarding points (admin):', error);
    
    const statusCode = error.message.includes('not found') ? 404 : 500;

    res.status(statusCode).json({
      success: false,
      message: error.message || 'Failed to award points'
    });
  }
};

/**
 * Admin: Process started sessions and award points
 * @route POST /reward-points/admin/process-started-sessions
 * @access Private (Admin only)
 */
export const processStartedSessions = async (req, res) => {
  try {
    console.log('[Admin] Manually triggering reward points for started sessions...');
    
    const results = await awardPointsForAllStartedSessions();

    res.status(200).json({
      success: true,
      results,
      message: `Awarded ${results.totalPointsAwarded} points to ${results.totalUsersAwarded} users`
    });
  } catch (error) {
    console.error('Error processing started sessions:', error);

    res.status(500).json({
      success: false,
      message: error.message || 'Failed to process started sessions'
    });
  }
};

