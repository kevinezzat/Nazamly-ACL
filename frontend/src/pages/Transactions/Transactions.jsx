import { useState, useEffect } from 'react';
import { getWalletTransactions, getWalletBalance } from '../../services/walletService';
import { FaArrowLeft, FaArrowRight, FaWallet, FaExchangeAlt, FaArrowUp, FaArrowDown, FaPlus } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import useTheme from '../../hooks/useTheme';

const TRANSACTION_TYPES = [
  { value: '', label: 'All' },
  { value: 'PAYMENT', label: 'Payments' },
  { value: 'REFUND', label: 'Refunds' }
];

const Transactions = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('');
  const [walletBalance, setWalletBalance] = useState(null);

  // Fetch wallet balance
  useEffect(() => {
    if (!isAuthenticated) return;
    
    const fetchBalance = async () => {
      const result = await getWalletBalance();
      if (result.success) {
        setWalletBalance(result.balance);
      } else if (result.status === 401) {
        // Session expired or unauthorized - show friendly message
        setError('Session expired or not authenticated. Please log in again.');
      }
    };
    fetchBalance();
  }, [isAuthenticated, navigate]);

  // Fetch transactions
  useEffect(() => {
    if (!isAuthenticated) return;
    
    const fetchTransactions = async () => {
      setLoading(true);
      setError(null);
      
      const result = await getWalletTransactions({
        page: pagination.page,
        limit: pagination.limit,
        type: activeFilter
      });

      if (result.success) {
        setTransactions(result.transactions);
        setPagination(prev => ({
          ...prev,
          total: result.pagination.total,
          pages: result.pagination.pages,
          hasNextPage: result.pagination.hasNextPage,
          hasPrevPage: result.pagination.hasPrevPage
        }));
      } else {
        setError(result.message);
      }
      setLoading(false);
    };

    fetchTransactions();
  }, [pagination.page, pagination.limit, activeFilter, isAuthenticated, navigate]);

  // Handle filter change
  const handleFilterChange = (type) => {
    setActiveFilter(type);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  // Handle pagination
  const goToPage = (page) => {
    if (page >= 1 && page <= pagination.pages) {
      setPagination(prev => ({ ...prev, page }));
    }
  };

  // Get transaction icon and color based on type
  const getTransactionStyle = (type) => {
    switch (type) {
      case 'PAYMENT':
        return { 
          icon: <FaArrowUp className="rotate-45" />, 
          color: 'text-red-400',
          bgColor: 'bg-red-500/20',
          label: 'Payment'
        };
      case 'REFUND':
        return { 
          icon: <FaArrowDown className="rotate-45" />, 
          color: 'text-green-400',
          bgColor: 'bg-green-500/20',
          label: 'Refund'
        };
      case 'DEPOSIT':
        return { 
          icon: <FaPlus />, 
          color: 'text-blue-400',
          bgColor: 'bg-blue-500/20',
          label: 'Deposit'
        };
      default:
        return { 
          icon: <FaExchangeAlt />, 
          color: 'text-gray-400',
          bgColor: 'bg-gray-500/20',
          label: 'Transaction'
        };
    }
  };

  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Format amount with sign
  const formatAmount = (amount) => {
    const absAmount = Math.abs(amount);
    const sign = amount >= 0 ? '+' : '-';
    return `${sign}${absAmount} EGP`;
  };

  return (
    <div className={`min-h-screen py-8 px-4 ${theme === 'light' ? 'bg-gray-50' : 'bg-[#0a0a0f]'}`}>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className={`p-2 rounded-lg ${theme === 'light' ? 'hover:bg-gray-200' : 'hover:bg-white/10'}`}
            >
              <FaArrowLeft className={theme === 'light' ? 'text-gray-700' : 'text-gray-300'} />
            </button>
            <div>
              <h1 className={`text-2xl font-bold ${theme === 'light' ? 'text-gray-900' : 'text-white'}`}>
                My Transactions
              </h1>
              <p className={`text-sm ${theme === 'light' ? 'text-gray-500' : 'text-gray-400'}`}>
                View your wallet transaction history
              </p>
            </div>
          </div>
          
          {/* Wallet Balance */}
          <div className={`flex items-center gap-3 px-4 py-3 rounded-xl ${
            theme === 'light' ? 'bg-white shadow-sm border border-gray-200' : 'bg-white/5 border border-white/10'
          }`}>
            <FaWallet className="text-primary-400" />
            <div>
              <div className={`text-xs ${theme === 'light' ? 'text-gray-500' : 'text-gray-400'}`}>Balance</div>
              <div className={`font-semibold ${theme === 'light' ? 'text-gray-900' : 'text-white'}`}>
                {walletBalance !== null ? `${walletBalance} EGP` : '...'}
              </div>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className={`flex gap-2 mb-6 p-1 rounded-xl ${
          theme === 'light' ? 'bg-gray-100' : 'bg-white/5'
        }`}>
          {TRANSACTION_TYPES.map((type) => (
            <button
              key={type.value}
              onClick={() => handleFilterChange(type.value)}
              className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
                activeFilter === type.value
                  ? 'bg-primary-500 text-white shadow-md'
                  : theme === 'light'
                    ? 'text-gray-600 hover:bg-gray-200'
                    : 'text-gray-400 hover:bg-white/10'
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>

        {/* Transaction List */}
        <div className={`rounded-2xl overflow-hidden ${
          theme === 'light' ? 'bg-white shadow-sm border border-gray-200' : 'bg-white/5 border border-white/10'
        }`}>
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className={theme === 'light' ? 'text-gray-500' : 'text-gray-400'}>Loading transactions...</p>
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <p className="text-red-400">{error}</p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="p-8 text-center">
              <FaExchangeAlt className={`text-4xl mx-auto mb-4 ${theme === 'light' ? 'text-gray-300' : 'text-gray-600'}`} />
              <p className={theme === 'light' ? 'text-gray-500' : 'text-gray-400'}>
                No transactions found
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {transactions.map((transaction) => {
                const style = getTransactionStyle(transaction.type, transaction.amount);
                return (
                  <div
                    key={transaction._id}
                    className={`p-4 flex items-center gap-4 ${
                      theme === 'light' ? 'hover:bg-gray-50' : 'hover:bg-white/5'
                    } transition-colors`}
                  >
                    {/* Icon */}
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${style.bgColor}`}>
                      <span className={style.color}>{style.icon}</span>
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <div className={`font-medium truncate ${theme === 'light' ? 'text-gray-900' : 'text-white'}`}>
                        {transaction.description}
                      </div>
                      <div className={`text-sm ${theme === 'light' ? 'text-gray-500' : 'text-gray-400'}`}>
                        {formatDate(transaction.createdAt)}
                        {transaction.metadata?.eventName && (
                          <span className="ml-2">• {transaction.metadata.eventName}</span>
                        )}
                      </div>
                    </div>

                    {/* Amount & Balance */}
                    <div className="text-right">
                      <div className={`font-semibold ${transaction.amount >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {formatAmount(transaction.amount)}
                      </div>
                      <div className={`text-xs ${theme === 'light' ? 'text-gray-400' : 'text-gray-500'}`}>
                        Balance: {transaction.balanceAfter} EGP
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {!loading && transactions.length > 0 && pagination.pages > 1 && (
            <div className={`flex items-center justify-between p-4 border-t ${
              theme === 'light' ? 'border-gray-200' : 'border-white/10'
            }`}>
              <button
                onClick={() => goToPage(pagination.page - 1)}
                disabled={!pagination.hasPrevPage}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  pagination.hasPrevPage
                    ? theme === 'light'
                      ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      : 'bg-white/10 text-white hover:bg-white/20'
                    : 'opacity-50 cursor-not-allowed text-gray-500'
                }`}
              >
                <FaArrowLeft className="text-xs" />
                Previous
              </button>

              <span className={`text-sm ${theme === 'light' ? 'text-gray-600' : 'text-gray-400'}`}>
                Page {pagination.page} of {pagination.pages}
              </span>

              <button
                onClick={() => goToPage(pagination.page + 1)}
                disabled={!pagination.hasNextPage}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  pagination.hasNextPage
                    ? theme === 'light'
                      ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      : 'bg-white/10 text-white hover:bg-white/20'
                    : 'opacity-50 cursor-not-allowed text-gray-500'
                }`}
              >
                Next
                <FaArrowRight className="text-xs" />
              </button>
            </div>
          )}
        </div>

        {/* Summary Footer */}
        {!loading && transactions.length > 0 && (
          <div className={`mt-4 text-center text-sm ${theme === 'light' ? 'text-gray-500' : 'text-gray-400'}`}>
            Showing {transactions.length} of {pagination.total} transactions
          </div>
        )}
      </div>
    </div>
  );
};

export default Transactions;
