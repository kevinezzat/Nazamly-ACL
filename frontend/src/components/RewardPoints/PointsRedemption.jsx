import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FaWallet } from 'react-icons/fa';
import GlassCard from '../ui/GlassCard';
import Button from '../ui/Button';

/**
 * PointsRedemption Component
 * Allows users to redeem their reward points
 */
const PointsRedemption = ({ currentPoints = 0, onRedeem, loading = false }) => {
  const [selectedOption, setSelectedOption] = useState(null);
  const [customAmount, setCustomAmount] = useState('');
  const [error, setError] = useState('');

  const redemptionOptions = [
    {
      id: 'wallet_100',
      type: 'wallet_credit',
      points: 100,
      value: '10 EGP',
      icon: <FaWallet />,
      title: 'Wallet Credit',
      description: 'Convert 100 points to 10 EGP wallet credit',
      color: 'from-blue-500 to-blue-600'
    },
    {
      id: 'wallet_500',
      type: 'wallet_credit',
      points: 500,
      value: '60 EGP',
      icon: <FaWallet />,
      title: 'Wallet Credit',
      description: 'Convert 500 points to 60 EGP wallet credit (20% bonus!)',
      color: 'from-green-500 to-green-600'
    },
    {
      id: 'wallet_1000',
      type: 'wallet_credit',
      points: 1000,
      value: '150 EGP',
      icon: <FaWallet />,
      title: 'Wallet Credit',
      description: 'Convert 1000 points to 150 EGP wallet credit (50% bonus!)',
      color: 'from-purple-500 to-purple-600'
    },
    {
      id: 'wallet_2000',
      type: 'wallet_credit',
      points: 2000,
      value: '350 EGP',
      icon: <FaWallet />,
      title: 'Wallet Credit',
      description: 'Convert 2000 points to 350 EGP wallet credit (75% bonus!)',
      color: 'from-pink-500 to-pink-600'
    }
  ];

  const handleRedeem = async () => {
    if (!selectedOption) {
      setError('Please select a redemption option');
      return;
    }

    const option = redemptionOptions.find(opt => opt.id === selectedOption);
    if (!option) {
      setError('Invalid option selected');
      return;
    }

    if (currentPoints < option.points) {
      setError(`You need ${option.points - currentPoints} more points for this reward`);
      return;
    }

    setError('');
    if (onRedeem) {
      await onRedeem(option.points, option.type);
    }
  };

  const canRedeem = (points) => currentPoints >= points;

  return (
    <GlassCard className="p-6 card-surface">
      <h3 className="text-lg font-bold font-brand text-var mb-2">Redeem Points</h3>
      <p className="text-sm muted mb-6">
        You have <span className="text-primary-400 font-semibold">{currentPoints.toLocaleString()}</span> points available
      </p>

      {error && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {redemptionOptions.map((option) => {
          const available = canRedeem(option.points);
          return (
            <motion.div
              key={option.id}
              whileHover={available ? { scale: 1.02 } : {}}
              whileTap={available ? { scale: 0.98 } : {}}
              onClick={() => available && setSelectedOption(option.id)}
              className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${
                selectedOption === option.id
                  ? 'border-primary-400 bg-primary-400/10'
                  : available
                  ? 'border-white/10 hover:border-white/30'
                  : 'border-white/5 opacity-50 cursor-not-allowed'
              }`}
            >
              {!available && (
                <div className="absolute top-2 right-2 px-2 py-1 bg-red-500/20 rounded text-xs text-red-400 font-semibold">
                  Locked
                </div>
              )}
              
              <div className="flex items-start gap-3 mb-3">
                <div className={`p-2 rounded-lg bg-gradient-to-br ${option.color} text-white text-xl`}>
                  {option.icon}
                </div>
                <div className="flex-1">
                  <h4 className="text-var font-semibold text-sm">{option.title}</h4>
                  <p className="text-xs muted">{option.description}</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold font-brand text-var">
                  {option.value}
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-primary-400">
                    {option.points} pts
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="flex justify-center">
        <Button
          variant="primary"
          size="sm"
          onClick={handleRedeem}
          disabled={!selectedOption || loading}
          className="px-6"
        >
          {loading ? 'Processing...' : 'Redeem Now'}
        </Button>
      </div>

      <div className="mt-4 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
        <p className="text-xs muted">
          <strong className="text-var">How to earn more points:</strong> You earn points automatically when you complete payments for events, workshops, gym sessions, or court bookings. The more you participate, the more you earn!
        </p>
      </div>
    </GlassCard>
  );
};

export default PointsRedemption;
