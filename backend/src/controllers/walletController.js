import * as walletService from '../services/walletService.js';
import { walletTransactionsQuerySchema } from '../validators/walletValidator.js';

/**
 * Get wallet balance
 * GET /api/wallet/balance
 * Allowed roles: Student, Staff, TA, Professor
 */
export const getBalanceHandler = async (req, res) => {
  try {
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const balance = await walletService.getBalance(userId);

    res.status(200).json({
      message: 'Wallet balance retrieved successfully',
      walletBalance: balance,
      currency: process.env.STRIPE_CURRENCY || 'USD'
    });
  } catch (error) {
    console.error('Error fetching wallet balance:', error);
    res.status(500).json({ message: 'Server error while fetching wallet balance' });
  }
};

/**
 * Get wallet transaction history
 * GET /api/wallet/transactions
 * Allowed roles: Student, Staff, TA, Professor
 */
export const getTransactionsHandler = async (req, res) => {
  try {
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Validate query parameters
    const { error, value } = walletTransactionsQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({ 
        message: 'Invalid query parameters',
        errors: error.details.map(d => d.message)
      });
    }

    const result = await walletService.getTransactionHistory(userId, value);

    res.status(200).json({
      message: 'Transaction history retrieved successfully',
      transactions: result.transactions,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error fetching wallet transactions:', error);
    res.status(500).json({ message: 'Server error while fetching transaction history' });
  }
};

/**
 * Get refund history (convenience endpoint - transactions filtered by REFUND type)
 * GET /api/wallet/refunds
 * Allowed roles: Student, Staff, TA, Professor
 */
export const getRefundsHandler = async (req, res) => {
  try {
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Validate query parameters (page and limit only)
    const { error, value } = walletTransactionsQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({ 
        message: 'Invalid query parameters',
        errors: error.details.map(d => d.message)
      });
    }

    // Force type to REFUND
    const options = {
      ...value,
      type: 'REFUND'
    };

    const result = await walletService.getTransactionHistory(userId, options);

    res.status(200).json({
      message: 'Refund history retrieved successfully',
      refunds: result.transactions,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error fetching refund history:', error);
    res.status(500).json({ message: 'Server error while fetching refund history' });
  }
};

/**
 * Get payment history (convenience endpoint - transactions filtered by PAYMENT type)
 * GET /api/wallet/payments
 * Allowed roles: Student, Staff, TA, Professor
 */
export const getPaymentsHandler = async (req, res) => {
  try {
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Validate query parameters
    const { error, value } = walletTransactionsQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({ 
        message: 'Invalid query parameters',
        errors: error.details.map(d => d.message)
      });
    }

    // Force type to PAYMENT
    const options = {
      ...value,
      type: 'PAYMENT'
    };

    const result = await walletService.getTransactionHistory(userId, options);

    res.status(200).json({
      message: 'Payment history retrieved successfully',
      payments: result.transactions,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error fetching payment history:', error);
    res.status(500).json({ message: 'Server error while fetching payment history' });
  }
};
