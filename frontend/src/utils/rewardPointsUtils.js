/**
 * Reward Points Utilities
 * Helper functions for the reward points system
 */

/**
 * Calculate points earned based on amount spent
 * @param {number} amount - Amount in EGP
 * @param {number} rate - Points per 100 EGP (default: 10)
 * @returns {number} Points earned
 */
export const calculatePointsEarned = (amount, rate = 10) => {
  if (!amount || amount <= 0) return 0;
  return Math.floor((amount / 100) * rate);
};

/**
 * Get tier based on points
 * @param {number} points - Total points
 * @returns {object} Tier information
 */
export const getTierInfo = (points) => {
  if (points >= 5000) {
    return {
      tier: 'Platinum',
      nextTier: null,
      pointsToNextTier: 0,
      color: 'purple'
    };
  } else if (points >= 2500) {
    return {
      tier: 'Gold',
      nextTier: 'Platinum',
      pointsToNextTier: 5000,
      color: 'yellow'
    };
  } else if (points >= 1000) {
    return {
      tier: 'Silver',
      nextTier: 'Gold',
      pointsToNextTier: 2500,
      color: 'gray'
    };
  } else {
    return {
      tier: 'Bronze',
      nextTier: 'Silver',
      pointsToNextTier: 1000,
      color: 'orange'
    };
  }
};

/**
 * Format points with localization
 * @param {number} points - Points to format
 * @returns {string} Formatted points string
 */
export const formatPoints = (points) => {
  if (points === null || points === undefined) return '0';
  return points.toLocaleString();
};

/**
 * Get redemption value in EGP
 * @param {number} points - Points to redeem
 * @param {string} type - Redemption type
 * @returns {number} Value in EGP
 */
export const getRedemptionValue = (points, type = 'wallet_credit') => {
  switch (type) {
    case 'wallet_credit':
      if (points >= 500) {
        // 20% bonus for 500+ points
        return (points / 100) * 12;
      }
      return points / 10; // Standard rate: 100 pts = 10 EGP
    case 'discount_coupon':
      // Discount percentage based on points
      if (points >= 500) return 20; // 20% off
      if (points >= 200) return 15; // 15% off
      if (points >= 100) return 10; // 10% off
      return 0;
    default:
      return 0;
  }
};

/**
 * Check if user has enough points for redemption
 * @param {number} currentPoints - User's current points
 * @param {number} requiredPoints - Points needed
 * @returns {boolean} True if user has enough points
 */
export const canRedeem = (currentPoints, requiredPoints) => {
  return currentPoints >= requiredPoints;
};

/**
 * Get transaction icon name based on category
 * @param {string} category - Transaction category
 * @returns {string} Icon name
 */
export const getTransactionIconName = (category) => {
  const iconMap = {
    event: 'FaTicketAlt',
    workshop: 'FaChalkboardTeacher',
    gym: 'FaDumbbell',
    session: 'FaDumbbell',
    court: 'FaFutbol',
    redeem: 'FaGift',
    default: 'FaStar'
  };
  return iconMap[category?.toLowerCase()] || iconMap.default;
};

/**
 * Format transaction description
 * @param {object} transaction - Transaction object
 * @returns {string} Formatted description
 */
export const formatTransactionDescription = (transaction) => {
  if (transaction.description) return transaction.description;
  
  if (transaction.type === 'redeem') {
    return 'Points Redeemed';
  }
  
  const category = transaction.category || 'Purchase';
  const action = transaction.points > 0 ? 'Earned' : 'Used';
  return `${category} - ${action}`;
};

/**
 * Get color class based on tier
 * @param {string} tier - Tier name
 * @returns {string} CSS color class
 */
export const getTierColorClass = (tier) => {
  const colorMap = {
    platinum: 'from-purple-500 to-purple-600',
    gold: 'from-yellow-500 to-yellow-600',
    silver: 'from-gray-400 to-gray-500',
    bronze: 'from-orange-500 to-orange-600'
  };
  return colorMap[tier?.toLowerCase()] || colorMap.bronze;
};

/**
 * Get congratulations message for tier upgrade
 * @param {string} newTier - New tier achieved
 * @returns {string} Congratulations message
 */
export const getTierUpgradeMessage = (newTier) => {
  const messages = {
    Silver: '🎉 Congratulations! You\'ve reached Silver Tier!',
    Gold: '🏆 Amazing! You\'ve achieved Gold Tier status!',
    Platinum: '💎 Incredible! You\'re now a Platinum member!'
  };
  return messages[newTier] || `Congratulations on reaching ${newTier} Tier!`;
};

/**
 * Validate redemption request
 * @param {number} currentPoints - User's current points
 * @param {number} redeemPoints - Points to redeem
 * @param {string} redeemFor - Redemption type
 * @returns {object} Validation result
 */
export const validateRedemption = (currentPoints, redeemPoints, redeemFor) => {
  if (!redeemPoints || redeemPoints <= 0) {
    return { valid: false, message: 'Invalid redemption amount' };
  }
  
  if (!canRedeem(currentPoints, redeemPoints)) {
    return { 
      valid: false, 
      message: `You need ${redeemPoints - currentPoints} more points for this reward` 
    };
  }
  
  const validTypes = ['wallet_credit', 'discount_coupon', 'special_reward'];
  if (!validTypes.includes(redeemFor)) {
    return { valid: false, message: 'Invalid redemption type' };
  }
  
  return { valid: true, message: 'Valid redemption' };
};

export default {
  calculatePointsEarned,
  getTierInfo,
  formatPoints,
  getRedemptionValue,
  canRedeem,
  getTransactionIconName,
  formatTransactionDescription,
  getTierColorClass,
  getTierUpgradeMessage,
  validateRedemption
};
