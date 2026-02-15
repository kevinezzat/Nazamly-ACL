import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FaArrowLeft, FaTrophy, FaHistory, FaGift } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';
import Button from '../../components/ui/Button';
import GlassCard from '../../components/ui/GlassCard';
import PointsBalance from '../../components/RewardPoints/PointsBalance';
import PointsHistory from '../../components/RewardPoints/PointsHistory';
import PointsRedemption from '../../components/RewardPoints/PointsRedemption';
import {
  getRewardPointsBalance,
  getRewardPointsHistory,
  getRewardPointsStats,
  redeemPoints
} from '../../services/rewardPointsService';

const SERVER_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

/**
 * RewardPoints Page
 * Displays reward points balance, history, and redemption options
 */
const RewardPoints = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // overview, history, redeem
  
  // Points data
  const [pointsData, setPointsData] = useState({
    points: 0,
    totalEarned: 0,
    tier: 'Bronze',
    nextTier: null,
    pointsToNextTier: 0
  });
  
  // History data
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [historyLoading, setHistoryLoading] = useState(false);
  
  // Stats data
  const [stats, setStats] = useState({
    totalEarned: 0,
    totalRedeemed: 0,
    thisMonth: 0
  });

  // Load points balance and stats
  const loadPointsData = async () => {
    setLoading(true);
    setError('');
    
    try {
      const [balanceRes, statsRes] = await Promise.all([
        getRewardPointsBalance(),
        getRewardPointsStats()
      ]);
      
      if (balanceRes.success) {
        setPointsData({
          points: balanceRes.points,
          totalEarned: balanceRes.totalEarned || balanceRes.points,
          tier: balanceRes.tier,
          nextTier: balanceRes.nextTier,
          pointsToNextTier: balanceRes.pointsToNextTier
        });
      } else if (!balanceRes.notReady) {
        setError(balanceRes.message);
      }
      
      if (statsRes.success) {
        setStats(statsRes.stats);
      }
    } catch (err) {
      setError('Failed to load points data');
    } finally {
      setLoading(false);
    }
  };

  // Load transaction history
  const loadHistory = async (page = 1) => {
    setHistoryLoading(true);
    try {
      const response = await getRewardPointsHistory({ page, limit: pagination.limit });
      if (response.success) {
        setTransactions(response.transactions);
        setPagination(prev => ({ ...prev, ...response.pagination }));
      }
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Handle points redemption
  const handleRedeem = async (points, redeemFor) => {
    setError('');
    setSuccess('');
    
    try {
      const response = await redeemPoints(points, redeemFor);
      if (response.success) {
        toast.success(response.message || ' Points redeemed successfully! ', {
          duration: 4000,
          position: 'top-center',
          style: {
            background: 'var(--bg)',
            color: 'var(--text)',
            border: '1px solid rgba(139, 92, 246, 0.3)',
          },
        });
        // Reload points data
        await loadPointsData();
        // Reload history if on that tab
        if (activeTab === 'history') {
          await loadHistory();
        }
      } else {
        setError(response.message);
      }
    } catch (err) {
      setError('Failed to redeem points');
    }
  };

  useEffect(() => {
    loadPointsData();
  }, []);

  useEffect(() => {
    if (activeTab === 'history') {
      loadHistory();
    }
  }, [activeTab]);

  // Socket listener for real-time reward points updates
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    const socket = io(SERVER_URL, {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('💎 Socket connected for reward points updates');
    });

    socket.on('rewardPointsUpdate', (data) => {
      console.log('💎 Reward points updated via socket:', data);
      // Update points data with new values
      setPointsData(prev => ({
        ...prev,
        points: data.points,
        totalEarned: data.totalEarned,
        tier: data.tier
      }));
      // Also update stats
      setStats(prev => ({
        ...prev,
        totalEarned: data.totalEarned
      }));
    });

    return () => {
      socket.off('rewardPointsUpdate');
      socket.off('connect');
      socket.disconnect();
    };
  }, []);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: <FaTrophy /> },
    { id: 'history', label: 'History', icon: <FaHistory /> },
    { id: 'redeem', label: 'Redeem', icon: <FaGift /> }
  ];

  return (
    <div className="min-h-screen py-24 px-4" style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
      <div className="container mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="outline"
            onClick={() => navigate(-1)}
            className="mb-4"
          >
            <FaArrowLeft className="mr-2" />
            Back
          </Button>
          
          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-bold font-brand text-var mb-2"
          >
            Reward Points
          </motion.h1>
          <p className="text-lg muted">
            Earn points with every purchase and redeem them for exclusive rewards!
          </p>
        </div>

        {/* Error/Success Messages */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400"
          >
            {error}
          </motion.div>
        )}
        
        {success && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-green-500/10 border border-green-500/30 rounded-lg text-green-400"
          >
            {success}
          </motion.div>
        )}

        {loading ? (
          <GlassCard className="p-8 card-surface text-center">
            <div className="muted">Loading your reward points...</div>
          </GlassCard>
        ) : (
          <>
            {/* Points Balance Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8"
            >
              <PointsBalance
                points={pointsData.points}
                totalEarned={pointsData.totalEarned}
                tier={pointsData.tier}
                nextTier={pointsData.nextTier}
                pointsToNextTier={pointsData.pointsToNextTier}
              />
            </motion.div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <GlassCard className="p-4 card-surface">
                  <div className="text-xs muted uppercase tracking-wider mb-1">Total Earned</div>
                  <div className="text-2xl font-bold text-green-400 font-brand">
                    {stats.totalEarned?.toLocaleString() || 0}
                  </div>
                  <div className="text-xs muted">All-time points earned</div>
                </GlassCard>
              </motion.div>
              
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <GlassCard className="p-4 card-surface">
                  <div className="text-xs muted uppercase tracking-wider mb-1">Total Redeemed</div>
                  <div className="text-2xl font-bold text-purple-400 font-brand">
                    {stats.totalRedeemed?.toLocaleString() || 0}
                  </div>
                  <div className="text-xs muted">Points used for rewards</div>
                </GlassCard>
              </motion.div>
            </div>

            {/* Tabs */}
            <div className="mb-6">
              <GlassCard className="p-2 card-surface inline-flex gap-2">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                      activeTab === tab.id
                        ? 'bg-primary-500 text-white'
                        : 'text-var hover:bg-white/5'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                ))}
              </GlassCard>
            </div>

            {/* Tab Content */}
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
            >
              {activeTab === 'overview' && (
                <GlassCard className="p-6 card-surface">
                  <h2 className="text-2xl font-bold font-brand text-var mb-4">How It Works</h2>
                  <div className="space-y-4">
                    <div className="flex gap-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-xl">
                        1
                      </div>
                      <div>
                        <h3 className="font-semibold text-var mb-1">Earn Points</h3>
                        <p className="text-sm muted">
                          Earn reward points automatically when you complete payments for events, workshops, gym sessions, or court bookings. 
                          The more you participate, the more points you earn!
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex gap-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-xl">
                        2
                      </div>
                      <div>
                        <h3 className="font-semibold text-var mb-1">Track Your Progress</h3>
                        <p className="text-sm muted">
                          Monitor your points balance, view transaction history, and track your tier progress. 
                          Climb through Bronze, Silver, Gold, and Platinum tiers for even better rewards!
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex gap-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center text-white font-bold text-xl">
                        3
                      </div>
                      <div>
                        <h3 className="font-semibold text-var mb-1">Redeem Rewards</h3>
                        <p className="text-sm muted">
                          Use your points for wallet credits, discount coupons, or special rewards. 
                          The choice is yours! Check out the Redeem tab to see all available options.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 p-4 bg-gradient-to-r from-primary-500/20 to-purple-500/20 border border-primary-500/30 rounded-lg">
                    <h3 className="font-semibold text-var mb-2">🎯 Earning Rate</h3>
                    <p className="text-sm muted">
                      Earn <strong className="text-primary-400">10 points</strong> for every <strong className="text-primary-400">100 EGP</strong> spent on campus activities.
                      Bonus points available during special promotions!
                    </p>
                  </div>
                </GlassCard>
              )}

              {activeTab === 'history' && (
                <div>
                  <PointsHistory transactions={transactions} loading={historyLoading} />
                  
                  {/* Pagination */}
                  {transactions.length > 0 && (
                    <div className="flex items-center justify-between mt-4">
                      <span className="text-sm muted">
                        Page {pagination.page} of {pagination.pages || 1}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={pagination.page <= 1 || historyLoading}
                          onClick={() => loadHistory(pagination.page - 1)}
                        >
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={pagination.page >= (pagination.pages || 1) || historyLoading}
                          onClick={() => loadHistory(pagination.page + 1)}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'redeem' && (
                <PointsRedemption
                  currentPoints={pointsData.points}
                  onRedeem={handleRedeem}
                  loading={loading}
                />
              )}
            </motion.div>
          </>
        )}
      </div>
    </div>
  );
};

export default RewardPoints;
