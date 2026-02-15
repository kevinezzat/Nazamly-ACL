import React from 'react';
import { motion } from 'framer-motion';
import { FaStar, FaTrophy, FaAward } from 'react-icons/fa';
import GlassCard from '../ui/GlassCard';

/**
 * PointsBalance Component
 * Displays the user's current reward points balance and tier
 */
const PointsBalance = ({ points = 0, totalEarned = 0, tier = 'Bronze', nextTier, pointsToNextTier, className = '' }) => {
  const getTierIcon = (tierName) => {
    switch (tierName?.toLowerCase()) {
      case 'gold':
        return <FaTrophy className="text-yellow-400" />;
      case 'silver':
        return <FaAward className="text-gray-300" />;
      case 'platinum':
        return <FaStar className="text-purple-400" />;
      default:
        return <FaStar className="text-orange-600" />;
    }
  };

  const getTierColor = (tierName) => {
    switch (tierName?.toLowerCase()) {
      case 'gold':
        return 'from-yellow-500 to-yellow-600';
      case 'silver':
        return 'from-gray-400 to-gray-500';
      case 'platinum':
        return 'from-purple-500 to-purple-600';
      default:
        return 'from-orange-500 to-orange-600';
    }
  };

  const getTierBorderColor = (tierName) => {
    switch (tierName?.toLowerCase()) {
      case 'gold':
        return 'border-yellow-500/50';
      case 'silver':
        return 'border-gray-400/50';
      case 'platinum':
        return 'border-purple-500/50';
      default:
        return 'border-orange-500/50';
    }
  };

  const getTierShadow = (tierName) => {
    switch (tierName?.toLowerCase()) {
      case 'gold':
        return 'shadow-yellow-500/20';
      case 'silver':
        return 'shadow-gray-400/20';
      case 'platinum':
        return 'shadow-purple-500/20';
      default:
        return 'shadow-orange-500/20';
    }
  };

  // Calculate progress based on totalEarned (tier is based on total earned, not current balance)
  const getTierThreshold = (tierName) => {
    switch (tierName?.toLowerCase()) {
      case 'platinum': return 5000;
      case 'gold': return 2500;
      case 'silver': return 1000;
      default: return 0;
    }
  };

  const currentTierThreshold = getTierThreshold(tier);
  const nextTierThreshold = getTierThreshold(nextTier);
  const progress = nextTier && nextTierThreshold > 0
    ? ((totalEarned - currentTierThreshold) / (nextTierThreshold - currentTierThreshold)) * 100
    : 100;

  return (
    <GlassCard className={`p-6 border-2 ${getTierBorderColor(tier)} shadow-lg ${getTierShadow(tier)} ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-brand text-var opacity-60 uppercase tracking-wider mb-1">
            Total Points Earned
          </h3>
          <div className="flex items-baseline gap-2">
            <motion.span
              key={totalEarned}
              initial={{ scale: 1.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-4xl font-bold text-var font-brand"
            >
              {totalEarned.toLocaleString()}
            </motion.span>
            <span className="text-sm muted">pts</span>
          </div>
          {points !== totalEarned && (
            <p className="text-xs muted mt-1">
              Available to redeem: {points.toLocaleString()} pts
            </p>
          )}
        </div>
        <div className={`p-4 rounded-full bg-gradient-to-br ${getTierColor(tier)} flex items-center justify-center shadow-lg`}>
          <div className="text-3xl text-white">
            {getTierIcon(tier)}
          </div>
        </div>
      </div>

      {/* Tier Badge */}
      <div className="mb-4">
        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-br ${getTierColor(tier)} text-white text-sm font-semibold shadow-md`}>
          {getTierIcon(tier)}
          <span>{tier} Tier</span>
        </div>
      </div>

      {/* Progress to Next Tier */}
      {nextTier && pointsToNextTier > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs muted">Progress to {nextTier}</span>
            <span className="text-xs font-semibold text-var">
              {totalEarned.toLocaleString()} / {(totalEarned + pointsToNextTier).toLocaleString()}
            </span>
          </div>
          <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(progress, 100)}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className={`h-full bg-gradient-to-r ${getTierColor(nextTier || tier)}`}
            />
          </div>
          <p className="text-xs muted mt-1">
            {pointsToNextTier.toLocaleString()} points to {nextTier}
          </p>
        </div>
      )}
    </GlassCard>
  );
};

export default PointsBalance;
