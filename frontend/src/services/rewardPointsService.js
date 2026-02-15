import api from '../utils/api';

/**
 * Reward Points Service
 * Handles reward points API calls for students, TAs, and professors
 */

/**
 * Get current user's reward points balance
 * @returns {Promise<{success: boolean, points: number, tier: string, message: string}>}
 */
export const getRewardPointsBalance = async () => {
  try {
    const response = await api.get('/reward-points/balance');
    return {
      success: true,
      points: response.data.points || 0,
      totalEarned: response.data.totalEarned || 0,
      tier: response.data.tier || 'Bronze',
      nextTier: response.data.nextTier,
      pointsToNextTier: response.data.pointsToNextTier,
      message: 'Points retrieved successfully'
    };
  } catch (error) {
    const statusCode = error?.response?.status;
    if ([401, 403, 404].includes(statusCode)) {
      return {
        success: false,
        notReady: true,
        status: statusCode,
        points: 0,
        message: 'Reward Points API not ready or authentication required.'
      };
    }
    return {
      success: false,
      points: 0,
      message: error?.response?.data?.message || error?.message || 'Failed to retrieve reward points'
    };
  }
};

/**
 * Get reward points history/transactions
 * @param {object} params - { page, limit, type }
 * @returns {Promise<{success: boolean, transactions: Array, pagination: object, message: string}>}
 */
export const getRewardPointsHistory = async ({ page = 1, limit = 10, type = '' } = {}) => {
  try {
    const params = { page, limit };
    if (type) params.type = type;
    const response = await api.get('/reward-points/history', { params });
    return {
      success: true,
      transactions: response.data.transactions || [],
      pagination: response.data.pagination || {},
      message: 'History retrieved successfully'
    };
  } catch (error) {
    const statusCode = error?.response?.status;
    if ([401, 403, 404].includes(statusCode)) {
      return {
        success: false,
        notReady: true,
        status: statusCode,
        message: 'Reward Points API not ready or authentication required.'
      };
    }
    return {
      success: false,
      transactions: [],
      message: error?.response?.data?.message || error?.message || 'Failed to retrieve points history'
    };
  }
};

/**
 * Get reward points statistics
 * @returns {Promise<{success: boolean, stats: object, message: string}>}
 */
export const getRewardPointsStats = async () => {
  try {
    const response = await api.get('/reward-points/stats');
    return {
      success: true,
      stats: response.data.stats || {},
      message: 'Stats retrieved successfully'
    };
  } catch (error) {
    return {
      success: false,
      stats: {},
      message: error?.response?.data?.message || error?.message || 'Failed to retrieve stats'
    };
  }
};

/**
 * Redeem reward points
 * @param {number} points - Number of points to redeem
 * @param {string} redemptionType - What to redeem for (e.g., 'wallet_credit', 'discount_coupon', 'special_reward')
 * @returns {Promise<{success: boolean, message: string}>}
 */
export const redeemPoints = async (points, redemptionType = 'wallet_credit') => {
  try {
    const response = await api.post('/reward-points/redeem', { points, redemptionType });
    return {
      success: true,
      data: response.data,
      message: response.data.message || '🎉 Points redeemed successfully! 🎊'
    };
  } catch (error) {
    return {
      success: false,
      message: error?.response?.data?.message || error?.message || 'Failed to redeem points'
    };
  }
};

export default {
  getRewardPointsBalance,
  getRewardPointsHistory,
  getRewardPointsStats,
  redeemPoints
};
