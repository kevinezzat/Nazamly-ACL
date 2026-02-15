import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import {
  getBalanceHandler,
  getTransactionsHandler,
  getRefundsHandler,
  getPaymentsHandler
} from '../controllers/walletController.js';

const router = express.Router();

// All wallet routes require authentication
// Allowed roles: Student, Staff, TA, Professor
const allowedRoles = ['Student', 'Staff', 'TA', 'Professor'];

/**
 * @route   GET /api/wallet/balance
 * @desc    Get user's wallet balance
 * @access  Private (Student, Staff, TA, Professor)
 */
router.get(
  '/balance',
  authenticate,
  authorize(...allowedRoles),
  getBalanceHandler
);

/**
 * @route   GET /api/wallet/transactions
 * @desc    Get user's transaction history with pagination and filtering
 * @access  Private (Student, Staff, TA, Professor)
 * @query   page (default: 1), limit (default: 20, max: 100), type (PAYMENT, REFUND, DEPOSIT)
 */
router.get(
  '/transactions',
  authenticate,
  authorize(...allowedRoles),
  getTransactionsHandler
);

/**
 * @route   GET /api/wallet/refunds
 * @desc    Get user's refund history (filtered transactions)
 * @access  Private (Student, Staff, TA, Professor)
 * @query   page (default: 1), limit (default: 20, max: 100)
 */
router.get(
  '/refunds',
  authenticate,
  authorize(...allowedRoles),
  getRefundsHandler
);

/**
 * @route   GET /api/wallet/payments
 * @desc    Get user's payment history (filtered transactions)
 * @access  Private (Student, Staff, TA, Professor)
 * @query   page (default: 1), limit (default: 20, max: 100)
 */
router.get(
  '/payments',
  authenticate,
  authorize(...allowedRoles),
  getPaymentsHandler
);

export default router;
