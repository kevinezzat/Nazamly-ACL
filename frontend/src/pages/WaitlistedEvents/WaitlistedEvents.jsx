import React, { useState, useEffect } from 'react';
import { getMyWaitlist, leaveWaitlist, waitlistEntryToEvent } from '../../services/waitlistService';
import { FaClock, FaMapMarkerAlt, FaCalendarAlt, FaUsers, FaTimes } from 'react-icons/fa';
import useAuth from '../../hooks/useAuth';

export default function WaitlistedEvents() {
  const { user } = useAuth();
  const [waitlistEntries, setWaitlistEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0 });
  const [leavingWaitlist, setLeavingWaitlist] = useState({});

  useEffect(() => {
    fetchWaitlist();
  }, [pagination.page]);

  const fetchWaitlist = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getMyWaitlist({ page: pagination.page, limit: pagination.limit });
      if (result.success) {
        setWaitlistEntries(result.items || []);
        setPagination(prev => ({ ...prev, ...result.pagination }));
      } else {
        setError(result.message || 'Failed to fetch waitlisted events');
      }
    } catch (err) {
      console.error('Error fetching waitlist:', err);
      setError('Failed to load waitlisted events');
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveWaitlist = async (eventId, eventName) => {
    if (!window.confirm(`Are you sure you want to leave the waitlist for "${eventName}"?`)) {
      return;
    }

    setLeavingWaitlist(prev => ({ ...prev, [eventId]: true }));
    try {
      const result = await leaveWaitlist(eventId);
      if (result.success) {
        // Remove from list
        setWaitlistEntries(prev => prev.filter(entry => {
          const id = entry.event?._id || entry.event?.id;
          return id !== eventId;
        }));
        alert('Successfully removed from waitlist');
      } else {
        alert(result.message || 'Failed to leave waitlist');
      }
    } catch (err) {
      console.error('Error leaving waitlist:', err);
      alert('Failed to leave waitlist');
    } finally {
      setLeavingWaitlist(prev => ({ ...prev, [eventId]: false }));
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'TBA';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading && waitlistEntries.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold text-gray-800 mb-6">Waitlisted Events</h1>
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Waitlisted Events</h1>
          <p className="text-gray-600 text-sm">
            Events you're waiting for. You'll receive an email notification if spots become available.
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* Empty State */}
        {!loading && waitlistEntries.length === 0 && (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <FaClock className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No Waitlisted Events</h3>
            <p className="text-gray-500 mb-6">
              You're not currently on any event waitlists. When an event reaches capacity, you can join its waitlist to be notified of openings.
            </p>
            <a
              href="/events"
              className="inline-block px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Browse Events
            </a>
          </div>
        )}

        {/* Waitlist Cards Grid */}
        {waitlistEntries.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {waitlistEntries.map((entry) => {
              const event = entry.event;
              if (!event) return null;
              
              const eventId = event._id || event.id;
              const isLeaving = leavingWaitlist[eventId];
              const spotsAvailable = entry.spotsAvailable || 0;
              const position = entry.waitlistPosition || 0;

              return (
                <div
                  key={eventId}
                  className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow overflow-hidden border border-gray-200"
                >
                  {/* Event Image */}
                  <div className="relative h-40 bg-gradient-to-br from-indigo-500 to-purple-600">
                    {event.heroImage?.url ? (
                      <img
                        src={event.heroImage.url}
                        alt={event.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <FaCalendarAlt className="w-12 h-12 text-white opacity-50" />
                      </div>
                    )}
                    
                    {/* Waitlist Badge */}
                    <div className="absolute top-3 right-3">
                      <div className="bg-amber-500 text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                        <FaClock className="w-3 h-3" />
                        Waitlisted
                      </div>
                    </div>
                  </div>

                  {/* Event Details */}
                  <div className="p-5">
                    <div className="mb-3">
                      <h3 className="text-lg font-semibold text-gray-800 mb-1 line-clamp-2">
                        {event.name}
                      </h3>
                      <span className="inline-block px-2 py-1 bg-indigo-100 text-indigo-700 text-xs rounded">
                        {event.type}
                      </span>
                    </div>

                    {/* Event Info */}
                    <div className="space-y-2 mb-4 text-sm text-gray-600">
                      {event.startDate && (
                        <div className="flex items-center gap-2">
                          <FaCalendarAlt className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="truncate">{formatDate(event.startDate)}</span>
                        </div>
                      )}
                      {event.location && (
                        <div className="flex items-center gap-2">
                          <FaMapMarkerAlt className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="truncate">{event.location}</span>
                        </div>
                      )}
                      {event.capacity && (
                        <div className="flex items-center gap-2">
                          <FaUsers className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span>
                            {entry.registeredCount || 0}/{event.capacity} registered
                            {spotsAvailable > 0 && (
                              <span className="ml-1 text-green-600 font-medium">
                                ({spotsAvailable} available!)
                              </span>
                            )}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Waitlist Position */}
                    <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                      <div className="text-xs text-amber-700">
                        <span className="font-semibold">Position:</span> #{position}
                      </div>
                      <div className="text-xs text-amber-600 mt-1">
                        Added: {formatDate(entry.addedAt)}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <a
                        href={`/events?eventId=${eventId}`}
                        className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium text-center transition-colors"
                      >
                        View Event
                      </a>
                      <button
                        onClick={() => handleLeaveWaitlist(eventId, event.name)}
                        disabled={isLeaving}
                        className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
                        title="Leave waitlist"
                      >
                        <FaTimes className="w-3 h-3" />
                        {isLeaving ? 'Leaving...' : 'Leave'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              disabled={pagination.page === 1}
              className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="px-4 py-2 text-sm text-gray-600">
              Page {pagination.page} of {pagination.pages}
            </span>
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              disabled={pagination.page >= pagination.pages}
              className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
