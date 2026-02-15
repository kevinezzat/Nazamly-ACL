import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from '../../components/EventsOffice';
import { SearchFilterBar } from '../../components/ui';
import EventCard from '../../components/RegisteredEvents/EventCard';
import { getEvents, unarchiveEvent } from '../../services/eventsService';
import useAuth from '../../hooks/useAuth';

/**
 * Archive Events page for Events Office users
 * Allows viewing, filtering, and managing archived events
 */
export default function ArchEvents() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [date, setDate] = useState('');
  const [type, setType] = useState('');
  // Sort state - default to date descending for archived events (most recent first)
  const [sortValue, setSortValue] = useState('startDate_desc');
  const [sortBy, setSortBy] = useState('startDate');
  const [sortOrder, setSortOrder] = useState('desc');

  const handleSortChange = (value, newSortBy, newSortOrder) => {
    setSortValue(value);
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
    setCurrentPage(1);
    fetchArchivedEvents({
      search: query || undefined,
      startDate: date ? new Date(date).toISOString() : undefined,
      type: type || undefined,
    }, newSortBy, newSortOrder);
  };

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [totalPages, setTotalPages] = useState(1);

  const fetchArchivedEvents = async (opts = {}, page = 1, sortByParam = sortBy, sortOrderParam = sortOrder) => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        sortBy: sortByParam,
        sortOrder: sortOrderParam,
        limit: itemsPerPage,
        page: page,
        isArchived: true, // Only fetch archived events server-side
        excludeTypes: 'GymSession', // Exclude GymSession events server-side
      };
      
      if (opts.search) params.search = opts.search;
      if (opts.location) params.location = opts.location;
      if (opts.eventName) params.eventName = opts.eventName;
      if (opts.professorName) params.professorName = opts.professorName;
      if (opts.type) params.type = opts.type;
      if (opts.startDate) params.startDateFrom = opts.startDate;

      console.log('[ArchEvents] Fetching archived events with params:', params);
      const { items, meta } = await getEvents(params, { useCache: false });
      console.log('[ArchEvents] Archived events response count:', items?.length, 'meta:', meta);

      setEvents(items || []);
      if (meta) {
        const pages = meta.pages || meta.totalPages || 1;
        setTotalPages(pages);
      } else {
        // Fallback: derive pages from count when meta absent
        const count = (items || []).length;
        setTotalPages(Math.max(1, Math.ceil(count / itemsPerPage)));
      }
    } catch (err) {
      console.error('Error fetching archived events:', err);
      setError(err?.message || 'Failed to load archived events');
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };



  useEffect(() => {
    fetchArchivedEvents({}, 1);
  }, []);

  // Fetch when page changes (server-side pagination)
  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    fetchArchivedEvents({
      search: query || undefined,
      startDate: date ? new Date(date).toISOString() : undefined,
      type: type || undefined,
    }, newPage);
  };

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    setCurrentPage(1);
    fetchArchivedEvents({
      search: query || undefined,
      startDate: date ? new Date(date).toISOString() : undefined,
      type: type || undefined,
    }, 1);
  };

  const handleUnarchiveEvent = async (eventId) => {
    try {
      const result = await unarchiveEvent(eventId);
      if (result && result.success) {
        setSuccess('Event unarchived successfully. It is now available in All Events.');
        setEvents(prev => prev.filter(event => event._id !== eventId && event.id !== eventId));
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(result?.error || 'Failed to unarchive event');
      }
    } catch (err) {
      console.error('Unarchive error:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to unarchive event');
    }
  };

  // Auto-search as the user types (debounced)
  const searchDebounce = useRef(null);
  useEffect(() => {
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(() => {
      setCurrentPage(1);
      fetchArchivedEvents({
        search: query || undefined,
        startDate: date ? new Date(date).toISOString() : undefined,
        type: type || undefined,
      }, 1);
    }, 500);

    return () => {
      if (searchDebounce.current) clearTimeout(searchDebounce.current);
    };
  }, [query, date, type]);

  // Server-side pagination: events already represent current page
  const paginatedEvents = events;

  const handleSidebarSelect = (item) => {
    if (item.id === 'create-bazaar') navigate('/eventsoffice/createbazaar')
    else if (item.id === 'create-trip') navigate('/eventsoffice/createtrip')
    else if (item.id === 'create-conference') navigate('/eventsoffice/createconference')
    else if (item.id === 'create-gym') navigate('/eventsoffice/creategym')
    else if (item.id === 'create-poll') navigate('/eventsoffice/createpoll')
    else if (item.id === 'Events') navigate('/eventsoffice/events')
    else if (item.id === 'dashboard') navigate('/eventsoffice')
    else if (item.id === 'gym-session') navigate('/eventsoffice/gym')
    else if (item.id === 'polls') navigate('/eventsoffice/polls')
    else if (item.id === 'loyalty-partners') navigate('/eventsoffice/loyalty-partners')
    else if (item.id === 'requests-workshops') navigate('/eventsoffice/requests')
    else if (item.id === 'requests-bazaars') navigate('/eventsoffice/bazaars')
    else if (item.id === 'requests-booths') navigate('/eventsoffice/booths')
    else if (item.id === 'reports-attendees') navigate('/eventsoffice/reports')
    else if (item.id === 'reports-sales') navigate('/eventsoffice/sales-report')
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <Sidebar onSelect={handleSidebarSelect} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col bg-background text-text overflow-hidden">
        {/* Header */}
        <header className="bg-card-surface p-4 border-b border-card-border">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-text font-brand">
              Archived Events
            </h1>
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/eventsoffice/events')}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium"
              >
                All Events
              </button>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 p-6 overflow-y-auto">
          {/* Status Messages */}
          {success && (
            <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
              {success}
            </div>
          )}
          
          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          {/* Search and Filter Bar */}
          <div className="mb-12 text-sm">
            <SearchFilterBar
              absolute={false}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              dateValue={date}
              onDateChange={(e) => setDate(e.target.value)}
              typeValue={type}
              onTypeChange={(e) => setType(e.target.value)}
              onSubmit={handleSubmit}
              showSort={true}
              sortValue={sortValue}
              onSortChange={handleSortChange}
              placeholder="Search archived events..."
              className="text-sm"
              style={{ width: 996, height: 44 }}
            />
          </div>

          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-8">
              <div className="text-text-secondary">Loading archived events...</div>
            </div>
          )}

          {/* Events Grid */}
          {!loading && paginatedEvents.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {paginatedEvents.map((event) => (
                <EventCard
                  key={event._id || event.id}
                  event={event}
                  showFavorite={false}
                  actions={[
                    {
                      label: 'Unarchive',
                      onClick: () => handleUnarchiveEvent(event._id || event.id),
                      className: 'bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm font-medium'
                    }
                  ]}
                />
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && paginatedEvents.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="text-text-secondary text-lg mb-2">
                No archived events found
              </div>
              <div className="text-text-muted text-sm">
                {query || date || type 
                  ? 'Try adjusting your search filters'
                  : 'Archived events will appear here when you archive past events'
                }
              </div>
            </div>
          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="flex items-center justify-center mt-8 gap-2">
              <button
                onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                disabled={currentPage <= 1}
                className="px-3 py-2 bg-card-surface border border-card-border rounded text-text disabled:opacity-50 hover:bg-card-hover"
              >
                Previous
              </button>
              
              <div className="flex items-center gap-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`px-3 py-2 rounded ${
                      currentPage === page
                        ? 'bg-accent text-white'
                        : 'bg-card-surface border border-card-border text-text hover:bg-card-hover'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>
              
              <button
                onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage >= totalPages}
                className="px-3 py-2 bg-card-surface border border-card-border rounded text-text disabled:opacity-50 hover:bg-card-hover"
              >
                Next
              </button>
            </div>
          )}

          {/* Stats */}
          {!loading && events.length > 0 && (
            <div className="mt-6 text-center text-text-secondary text-sm">
              Page {currentPage} of {totalPages} • {events.length} events on this page
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
