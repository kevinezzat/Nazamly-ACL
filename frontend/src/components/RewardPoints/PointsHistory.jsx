import React from 'react';
import { motion } from 'framer-motion';
import { FaArrowUp, FaArrowDown, FaTicketAlt, FaDumbbell, FaFutbol, FaChalkboardTeacher, FaGift } from 'react-icons/fa';
import GlassCard from '../ui/GlassCard';

/**
 * PointsHistory Component
 * Displays the history of reward points transactions
 */
const PointsHistory = ({ transactions = [], loading = false }) => {
  const getTransactionIcon = (type, category) => {
    if (type === 'redeem') {
      return <FaGift className="text-purple-400" />;
    }
    
    switch (category?.toLowerCase()) {
      case 'event':
      case 'workshop':
        return <FaTicketAlt className="text-blue-400" />;
      case 'gym':
      case 'session':
        return <FaDumbbell className="text-green-400" />;
      case 'court':
        return <FaFutbol className="text-orange-400" />;
      default:
        return <FaChalkboardTeacher className="text-cyan-400" />;
    }
  };

  const getTransactionTitle = (transaction) => {
    if (transaction.type === 'redeem') {
      return transaction.description || 'Points Redeemed';
    }
    return transaction.description || `${transaction.category || 'Purchase'} - ${transaction.amount > 0 ? 'Earned' : 'Used'}`;
  };

  if (loading) {
    return (
      <GlassCard className="p-6 card-surface">
        <div className="muted">Loading transaction history...</div>
      </GlassCard>
    );
  }

  if (transactions.length === 0) {
    return (
      <GlassCard className="p-6 card-surface">
        <div className="text-center py-8">
          <div className="text-4xl mb-2 opacity-50">🎯</div>
          <p className="muted">No transaction history yet.</p>
          <p className="text-sm muted mt-1">Start earning points by booking events, workshops, and sessions!</p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="p-6 card-surface">
      <h3 className="text-lg font-bold font-brand text-var mb-4">Points History</h3>
      <div className="space-y-3">
        {transactions.map((transaction, index) => (
          <motion.div
            key={transaction._id || index}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5 transition-colors"
            style={{ borderLeft: '3px solid var(--primary)' }}
          >
            <div className="flex items-center gap-3 flex-1">
              <div className="p-2 rounded-full bg-white/10">
                {getTransactionIcon(transaction.type, transaction.category)}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-var font-medium text-sm">
                    {getTransactionTitle(transaction)}
                  </p>
                  {transaction.type === 'earn' && (
                    <FaArrowUp className="text-green-400 text-xs" />
                  )}
                  {transaction.type === 'redeem' && (
                    <FaArrowDown className="text-red-400 text-xs" />
                  )}
                </div>
                <p className="text-xs muted">
                  {new Date(transaction.createdAt || transaction.date).toLocaleString()}
                </p>
                {transaction.eventName && (
                  <p className="text-xs text-primary-400 mt-1">
                    {transaction.eventName}
                  </p>
                )}
              </div>
            </div>
            <div className="text-right">
              <div
                className={`text-lg font-bold font-brand ${
                  transaction.points > 0 ? 'text-green-400' : 'text-red-400'
                }`}
              >
                {transaction.points > 0 ? '+' : ''}{transaction.points}
              </div>
              <div className="text-xs muted">pts</div>
            </div>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  );
};

export default PointsHistory;
