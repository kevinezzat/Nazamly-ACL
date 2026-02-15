import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from '../../components/EventsOffice';
import { getPolls, deletePoll } from '../../services/pollService';
import { PlusIcon, TrashIcon } from '@heroicons/react/20/solid';

export default function EOPolls() {
  const navigate = useNavigate();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchPolls = async () => {
    setLoading(true);
    const result = await getPolls();
    if (result.success) {
      setPolls(result.data.polls || result.data || []);
    } else {
      setError('Failed to load polls: ' + result.error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPolls();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this poll?')) return;
    
    const result = await deletePoll(id);
    if (result.success) {
      setPolls(prev => prev.filter(p => p._id !== id));
    } else {
      alert('Failed to delete poll: ' + result.error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400';
      case 'draft': return 'text-gray-600 bg-gray-100 dark:bg-gray-800 dark:text-gray-400';
      case 'closed': return 'text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-400';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="min-h-screen flex transition-colors duration-300" style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-main)' }}>
      <Sidebar activeId="polls" />
      
      <div className="flex-1 p-8 overflow-y-auto h-screen">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Polls</h1>
          <button
            onClick={() => navigate('/eventsoffice/createpoll')}
            className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors"
          >
            <PlusIcon className="w-5 h-5 mr-2" />
            Create Poll
          </button>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-10 opacity-60">Loading polls...</div>
        ) : polls.length === 0 ? (
          <div className="text-center py-10 opacity-60 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-dashed border-gray-300 dark:border-gray-700">
            <p className="text-lg mb-2">No polls found</p>
            <p className="text-sm">Create a new poll to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {polls.map(poll => (
              <div 
                key={poll._id} 
                className="p-6 rounded-lg shadow-sm flex justify-between items-start"
                style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)' }}
              >
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-xl font-semibold">{poll.title}</h3>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${getStatusColor(poll.status)}`}>
                      {poll.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="opacity-70 mb-4 max-w-2xl">{poll.description}</p>
                  
                  <div className="flex gap-6 text-sm opacity-60">
                    <div>
                      <span className="font-medium">Voting:</span>{' '}
                      {new Date(poll.votingPeriod.startDate).toLocaleDateString()} - {new Date(poll.votingPeriod.endDate).toLocaleDateString()}
                    </div>
                    <div>
                      <span className="font-medium">Options:</span> {poll.options?.length || 0}
                    </div>
                    <div>
                      <span className="font-medium">Votes:</span> {poll.totalVotes || 0}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleDelete(poll._id)}
                  className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                  title="Delete Poll"
                >
                  <TrashIcon className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
