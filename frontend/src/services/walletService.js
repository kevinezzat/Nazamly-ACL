import api from '../utils/api';

/**
 * Wallet Service
 * Handles wallet-related API calls
 */

/**
 * Get current user's wallet balance
 * @returns {Promise<{success: boolean, balance: number, currency: string, message: string}>}
 */
export const getWalletBalance = async () => {
  try {
    const response = await api.get('/wallet/balance');
    return {
      success: true,
      balance: response.data.walletBalance,
      currency: response.data.currency,
      message: 'Balance retrieved successfully'
    };
  } catch (error) {
    const statusCode = error?.response?.status;
    if ([401, 403, 404].includes(statusCode)) {
      return {
        success: false,
        notReady: true,
        status: statusCode,
        message: 'Wallet API not ready or authentication required.'
      };
    }
    return {
      success: false,
      message: error?.response?.data?.message || error?.message || 'Failed to retrieve wallet balance'
    };
  }
};

/**
 * Get current user's wallet transactions
 * @param {object} params - { page, limit, type }
 * @returns {Promise<{success: boolean, transactions: Array, pagination: object, message: string}>}
 */
export const getWalletTransactions = async ({ page = 1, limit = 10, type = '' } = {}) => {
  try {
    const params = { page, limit };
    if (type) params.type = type;
    const response = await api.get('/wallet/transactions', { params });
    return {
      success: true,
      transactions: response.data.transactions,
      pagination: response.data.pagination,
      message: 'Transactions retrieved successfully'
    };
  } catch (error) {
    const statusCode = error?.response?.status;
    if ([401, 403, 404].includes(statusCode)) {
      return {
        success: false,
        notReady: true,
        status: statusCode,
        message: 'Wallet API not ready or authentication required.'
      };
    }
    return {
      success: false,
      message: error?.response?.data?.message || error?.message || 'Failed to retrieve transactions'
    };
  }
};

export default {
  getWalletBalance,
  getWalletTransactions
};
