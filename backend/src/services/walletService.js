import User from '../models/User.js';
import Transaction from '../models/Transaction.js';

/**
 * Get user's wallet balance
 * @param {string} userId - User ID
 * @returns {Promise<number>} Current wallet balance
 */
export const getBalance = async (userId) => {
  const user = await User.findById(userId).select('walletBalance');
  
  if (!user) {
    throw new Error('User not found');
  }
  
  return user.walletBalance;
};

/**
 * Validate if user has sufficient funds
 * @param {string} userId - User ID
 * @param {number} amount - Required amount
 * @returns {Promise<boolean>} True if sufficient, throws error otherwise
 */
export const validateSufficientFunds = async (userId, amount) => {
  const balance = await getBalance(userId);
  
  if (balance < amount) {
    throw new Error(`Insufficient wallet balance. Required: $${amount}, Available: $${balance}`);
  }
  
  return true;
};

/**
 * Deduct amount from user's wallet (for payments)
 * @param {string} userId - User ID
 * @param {number} amount - Amount to deduct
 * @param {string} eventId - Event ID
 * @param {string} registrationId - Registration ID
 * @param {string} eventName - Event name for transaction description
 * @param {object} session - MongoDB session for transaction
 * @returns {Promise<object>} Balance before and after
 */
export const deductFromWallet = async (userId, amount, eventId, registrationId, eventName, session) => {
  // Validate sufficient funds
  await validateSufficientFunds(userId, amount);
  
  const user = await User.findById(userId).session(session);
  
  if (!user) {
    throw new Error('User not found');
  }
  
  const balanceBefore = user.walletBalance;
  const balanceAfter = balanceBefore - amount;
  
  // Update wallet balance
  user.walletBalance = balanceAfter;
  await user.save({ session });
  
  // Create transaction record
  await createTransaction(
    userId,
    'PAYMENT',
    -amount, // Negative for deduction
    `Paid for ${eventName}`,
    {
      event: eventId,
      registration: registrationId,
      eventName: eventName,
      paymentMethod: 'Wallet'
    },
    balanceBefore,
    balanceAfter,
    session
  );
  
  return { balanceBefore, balanceAfter };
};

/**
 * Add amount to user's wallet (for refunds)
 * @param {string} userId - User ID
 * @param {number} amount - Amount to add
 * @param {string} eventId - Event ID
 * @param {string} registrationId - Registration ID
 * @param {string} eventName - Event name for transaction description
 * @param {string} reason - Reason for refund
 * @param {object} session - MongoDB session for transaction
 * @returns {Promise<object>} Balance before and after
 */
export const creditToWallet = async (userId, amount, eventId, registrationId, eventName, reason, session) => {
  const user = await User.findById(userId).session(session);
  
  if (!user) {
    throw new Error('User not found');
  }
  
  const balanceBefore = user.walletBalance;
  const balanceAfter = balanceBefore + amount;
  
  // Update wallet balance
  user.walletBalance = balanceAfter;
  await user.save({ session });
  
  // Create transaction record
  await createTransaction(
    userId,
    'REFUND',
    amount, // Positive for addition
    reason || `Refund for ${eventName}`,
    {
      event: eventId,
      registration: registrationId,
      eventName: eventName,
      paymentMethod: null
    },
    balanceBefore,
    balanceAfter,
    session
  );
  
  return { balanceBefore, balanceAfter };
};

/**
 * Create a transaction record for audit trail
 * @param {string} userId - User ID
 * @param {string} type - Transaction type (PAYMENT, REFUND, DEPOSIT)
 * @param {number} amount - Transaction amount (negative for deductions, positive for additions)
 * @param {string} description - Transaction description
 * @param {object} metadata - Additional metadata
 * @param {number} balanceBefore - Balance before transaction
 * @param {number} balanceAfter - Balance after transaction
 * @param {object} session - MongoDB session for transaction
 * @returns {Promise<object>} Created transaction
 */
export const createTransaction = async (
  userId,
  type,
  amount,
  description,
  metadata = {},
  balanceBefore,
  balanceAfter,
  session = null
) => {
  const transaction = new Transaction({
    user: userId,
    type,
    amount,
    description,
    metadata,
    balanceBefore,
    balanceAfter,
    createdAt: new Date()
  });
  
  if (session) {
    await transaction.save({ session });
  } else {
    await transaction.save();
  }
  
  return transaction;
};

/**
 * Get user's transaction history with pagination
 * @param {string} userId - User ID
 * @param {object} options - Query options (page, limit, type)
 * @returns {Promise<object>} Transactions with pagination info
 */
export const getTransactionHistory = async (userId, options = {}) => {
  const {
    page = 1,
    limit = 20,
    type = null
  } = options;
  
  const skip = (page - 1) * limit;
  
  const filter = { user: userId };
  
  if (type) {
    filter.type = type;
  }
  
  const transactions = await Transaction.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('metadata.event', 'name type')
    .lean();
  
  const totalCount = await Transaction.countDocuments(filter);
  
  return {
    transactions,
    pagination: {
      total: totalCount,
      page,
      limit,
      pages: Math.ceil(totalCount / limit),
      hasNextPage: page < Math.ceil(totalCount / limit),
      hasPrevPage: page > 1
    }
  };
};
