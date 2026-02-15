import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { fetchActivePolls, castVote } from '../../services/pollsService';
import Button from '../../components/ui/Button';

const Polls = () => {
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(null); // pollId being submitted

  useEffect(() => {
    loadPolls();
  }, []);

  const loadPolls = async () => {
    setLoading(true);
    const result = await fetchActivePolls();
    if (result.success) {
      setPolls(result.data.polls || []);
    } else {
      setError(result.message);
      toast.error(result.message);
    }
    setLoading(false);
  };

  const handleVote = async (pollId, applicationId) => {
    setSubmitting(pollId);
    const result = await castVote(pollId, applicationId);
    
    if (result.success) {
      toast.success(result.message || 'Vote cast successfully!');
      // Refresh polls to show updated counts and user selection
      await loadPolls();
    } else {
      toast.error(result.message);
    }
    setSubmitting(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-24 pb-12 px-4 container mx-auto flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[var(--primary)]"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen pt-24 pb-12 px-4 container mx-auto text-center">
        <h2 className="text-2xl font-bold text-red-500 mb-4">Error Loading Polls</h2>
        <p className="text-[var(--text-muted)] mb-6">{error}</p>
        <Button onClick={loadPolls}>Try Again</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-12 px-4 bg-[var(--bg)] text-[var(--text)] font-brand">
      <div className="container mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-center"
        >
          <h1 className="text-4xl font-bold mb-4 text-transparent bg-clip-text bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)]">
            Vendor Polls
          </h1>
          <p className="text-[var(--text-muted)] text-lg">
            Vote for the vendors you want to see on campus!
          </p>
        </motion.div>

        {polls.length === 0 ? (
          <div className="text-center py-12 card-surface rounded-xl border border-[var(--border)]">
            <p className="text-xl text-[var(--text-muted)]">No active polls at the moment.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {polls.map((poll, index) => (
              <motion.div
                key={poll._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="card-surface rounded-xl p-6 shadow-lg border border-[var(--border)]"
              >
                <div className="mb-6">
                  <h2 className="text-2xl font-bold mb-2">{poll.title}</h2>
                  {poll.description && (
                    <p className="text-[var(--text-muted)]">{poll.description}</p>
                  )}
                  <div className="mt-2 text-sm text-[var(--text-muted)] flex gap-4">
                    {poll.votingPeriod?.endDate && (
                      <span>Ends: {new Date(poll.votingPeriod.endDate).toLocaleDateString()}</span>
                    )}
                    <span>Total Votes: {poll.totalVotes}</span>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {poll.options.map((option) => {
                    const isSelected = poll.userVotedFor === option._id;
                    const percentage = poll.totalVotes > 0 
                      ? Math.round((option.voteCount / poll.totalVotes) * 100) 
                      : 0;

                    return (
                      <div
                        key={option._id}
                        className={`relative p-4 rounded-lg border transition-all duration-200 ${
                          isSelected
                            ? 'border-[var(--primary)] bg-[var(--primary)]/10'
                            : 'border-[var(--border)] hover:border-[var(--primary)]/50'
                        }`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h3 className="font-bold text-lg">
                              {option.vendor?.CompanyName || 'Unknown Vendor'}
                            </h3>
                            {option.boothSize && (
                              <span className="text-xs px-2 py-1 rounded-full bg-[var(--overlay-bg)]">
                                {option.boothSize}
                              </span>
                            )}
                          </div>
                          {isSelected && (
                            <span className="text-[var(--primary)] text-sm font-bold bg-[var(--primary)]/20 px-2 py-1 rounded">
                              Voted
                            </span>
                          )}
                        </div>

                        <div className="mt-4">
                          <div className="flex justify-between text-sm mb-1">
                            <span>{option.voteCount} votes</span>
                            <span>{percentage}%</span>
                          </div>
                          <div className="w-full bg-[var(--overlay-bg)] rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-[var(--primary)] h-full transition-all duration-500"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>

                        <div className="mt-4">
                          <Button
                            variant={isSelected ? "outline" : "primary"}
                            size="sm"
                            fullWidth
                            disabled={submitting === poll._id}
                            onClick={() => handleVote(poll._id, option._id)}
                          >
                            {isSelected ? 'Voted' : 'Vote'}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Polls;
