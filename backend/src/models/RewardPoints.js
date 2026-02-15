import mongoose from 'mongoose';

const { Schema, model } = mongoose;

/**
 * RewardPointsTransaction Schema
 * Tracks individual reward points transactions (earned and redeemed)
 */
const RewardPointsTransactionSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  points: {
    type: Number,
    required: true
  },
  type: {
    type: String,
    enum: ['earn', 'redeem'],
    required: true
  },
  category: {
    type: String,
    enum: ['event', 'workshop', 'gym', 'court', 'wallet_credit', 'discount_coupon', 'special_reward', 'event_cancellation', 'gym_cancellation', 'court_cancellation', 'ushering', 'ushering_cancellation'],
    required: true
  },
  description: {
    type: String,
    required: true
  },
  relatedEvent: {
    type: Schema.Types.ObjectId,
    ref: 'Event',
    required: false
  },
  relatedGymSession: {
    type: Schema.Types.ObjectId,
    ref: 'GymSession',
    required: false
  },
  relatedCourtReservation: {
    type: Schema.Types.ObjectId,
    ref: 'CourtReservation',
    required: false
  },
  relatedUsheringApplication: {
    type: Schema.Types.ObjectId,
    ref: 'UsheringApplication',
    required: false
  },
  relatedPayment: {
    type: Schema.Types.ObjectId,
    ref: 'Transaction',
    required: false
  },
  amountSpent: {
    type: Number,
    required: false // Only for 'earn' transactions
  },
  redemptionValue: {
    type: Number,
    required: false // Only for 'redeem' transactions (value in EGP)
  },
  balanceAfter: {
    type: Number,
    required: true
  }
}, {
  timestamps: true
});

// Index for efficient querying
RewardPointsTransactionSchema.index({ user: 1, createdAt: -1 });
RewardPointsTransactionSchema.index({ user: 1, type: 1 });

/**
 * RewardPoints Schema
 * Stores user's total reward points balance and tier information
 */
const RewardPointsSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  totalPoints: {
    type: Number,
    default: 0,
    min: 0
  },
  totalEarned: {
    type: Number,
    default: 0,
    min: 0
  },
  totalRedeemed: {
    type: Number,
    default: 0,
    min: 0
  },
  tier: {
    type: String,
    enum: ['Bronze', 'Silver', 'Gold', 'Platinum'],
    default: 'Bronze'
  },
  lastEarnedAt: {
    type: Date,
    required: false
  },
  lastRedeemedAt: {
    type: Date,
    required: false
  }
}, {
  timestamps: true
});

// Method to calculate tier based on total points earned
RewardPointsSchema.methods.calculateTier = function() {
  if (this.totalEarned >= 5000) {
    return 'Platinum';
  } else if (this.totalEarned >= 2500) {
    return 'Gold';
  } else if (this.totalEarned >= 1000) {
    return 'Silver';
  } else {
    return 'Bronze';
  }
};

// Method to get tier info
RewardPointsSchema.methods.getTierInfo = function() {
  const tier = this.calculateTier();
  let nextTier = null;
  let pointsToNextTier = 0;

  if (tier === 'Bronze') {
    nextTier = 'Silver';
    pointsToNextTier = 1000 - this.totalEarned;
  } else if (tier === 'Silver') {
    nextTier = 'Gold';
    pointsToNextTier = 2500 - this.totalEarned;
  } else if (tier === 'Gold') {
    nextTier = 'Platinum';
    pointsToNextTier = 5000 - this.totalEarned;
  }

  return {
    tier,
    nextTier,
    pointsToNextTier: Math.max(0, pointsToNextTier)
  };
};

// Method to add points (earn)
RewardPointsSchema.methods.addPoints = async function(points, transactionData) {
  this.totalPoints += points;
  this.totalEarned += points;
  this.lastEarnedAt = new Date();
  this.tier = this.calculateTier();

  const transaction = new RewardPointsTransaction({
    user: this.user,
    points: points,
    type: 'earn',
    balanceAfter: this.totalPoints,
    ...transactionData
  });

  await transaction.save();
  await this.save();

  return { points: this.totalPoints, transaction };
};

// Method to deduct points for cancellations (reduces both totalPoints and totalEarned)
RewardPointsSchema.methods.deductPointsForCancellation = async function(points, transactionData) {
  // Deduct from total points (current balance)
  const actualDeduction = Math.min(this.totalPoints, points);
  this.totalPoints -= actualDeduction;
  
  // Also deduct from total earned (since the activity was cancelled)
  this.totalEarned = Math.max(0, this.totalEarned - points);
  
  // Recalculate tier based on updated totalEarned
  this.tier = this.calculateTier();

  const transaction = new RewardPointsTransaction({
    user: this.user,
    points: -actualDeduction,
    type: 'redeem', // Use redeem type for cancellation deductions
    balanceAfter: this.totalPoints,
    ...transactionData
  });

  await transaction.save();
  await this.save();

  return { points: this.totalPoints, transaction, actualDeduction };
};

// Method to redeem points
RewardPointsSchema.methods.redeemPoints = async function(points, transactionData) {
  if (this.totalPoints < points) {
    throw new Error('Insufficient points for redemption');
  }

  this.totalPoints -= points;
  this.totalRedeemed += points;
  this.lastRedeemedAt = new Date();
  this.tier = this.calculateTier();

  const transaction = new RewardPointsTransaction({
    user: this.user,
    points: -points, // Negative for redemption
    type: 'redeem',
    balanceAfter: this.totalPoints,
    ...transactionData
  });

  await transaction.save();
  await this.save();

  return { points: this.totalPoints, transaction };
};

// Static method to get or create user's reward points
RewardPointsSchema.statics.getOrCreateForUser = async function(userId) {
  let rewardPoints = await this.findOne({ user: userId });
  
  if (!rewardPoints) {
    try {
      rewardPoints = new this({ user: userId });
      await rewardPoints.save();
    } catch (error) {
      // Handle duplicate key error - document might have been created by another request
      if (error.code === 11000) {
        rewardPoints = await this.findOne({ user: userId });
        if (!rewardPoints) {
          throw new Error('Failed to create or retrieve reward points record');
        }
      } else {
        throw error;
      }
    }
  }

  return rewardPoints;
};

// Pre-save hook to update tier
RewardPointsSchema.pre('save', function(next) {
  this.tier = this.calculateTier();
  next();
});

const RewardPoints = model('RewardPoints', RewardPointsSchema);
const RewardPointsTransaction = model('RewardPointsTransaction', RewardPointsTransactionSchema);

export { RewardPoints, RewardPointsTransaction };
export default RewardPoints;
