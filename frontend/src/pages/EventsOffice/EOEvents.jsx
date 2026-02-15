import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from '../../components/EventsOffice';
import { SearchFilterBar } from '../../components/ui';
import EventCard from '../../components/landing/EventCard';
import { getEvents } from '../../services/eventsService';

/**
 * Events Office / Admin view: Events + Filters beside the sidebar
 * - Left: Sidebar
 * - Right: Filters and Event cards grid
 */
export default function EOEvents() {
  const [query, setQuery] = useState('');
  const [date, setDate] = useState('');
  const [type, setType] = useState('');
  // Sort state - default to date earliest first
  const [sortValue, setSortValue] = useState('startDate_asc');
  const [sortBy, setSortBy] = useState('startDate');
  const [sortOrder, setSortOrder] = useState('asc');

  const handleSortChange = (value, newSortBy, newSortOrder) => {
    setSortValue(value);
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
    setCurrentPage(1);
    fetchEvents({
      search: query || undefined,
      startDate: date ? new Date(date).toISOString() : undefined,
      type: type || undefined,
    }, 1, newSortBy, newSortOrder);
  };

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const location = useLocation()
  const [refreshedFromNavState, setRefreshedFromNavState] = useState(false)
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [success, setSuccess] = useState('');
  const itemsPerPage = 8;

  // Track initial render to avoid duplicate fetches
  const isFirstQuery = useRef(true);
  const isFirstDate = useRef(true);

  const fetchEvents = async (opts = {}, page = 1, sortByParam = sortBy, sortOrderParam = sortOrder) => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        status: 'Published',
        sortBy: sortByParam,
        sortOrder: sortOrderParam,
        limit: itemsPerPage,
        page: page,
        isArchived: false, // Filter out archived events server-side
        excludeTypes: 'GymSession', // Exclude GymSession events server-side for accurate pagination
      };
      // Don't set startDateFrom to fetch all events (including unarchived past events)
      if (opts.search) params.search = opts.search;
      if (opts.location) params.location = opts.location;
      if (opts.eventName) params.eventName = opts.eventName;
      if (opts.professorName) params.professorName = opts.professorName;
      if (opts.type) params.type = opts.type;
      if (opts.startDate) params.startDateFrom = opts.startDate;

      const { items, meta } = await getEvents(params, { useCache: false });
      setEvents(items || []);
      
      // Update pagination from server response
      if (meta) {
        const total = meta.total || meta.totalItems || meta.count || 0;
        const pages = meta.pages || meta.totalPages || Math.ceil(total / itemsPerPage) || 1;
        setTotalPages(pages);
      } else {
        setTotalPages(1);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents({}, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If we navigated here with state indicating a newly created/updated bazaar,
  // refetch events so the new bazaar shows immediately.
  useEffect(() => {
    if (refreshedFromNavState) return
    try {
      const active = location?.state?.activeItem
      if (active === 'bazaars' || active === 'trips' || active === 'conferences') {
        fetchEvents({}, currentPage)
        setRefreshedFromNavState(true)
      }
    } catch (error) {
      // ignore but keep minimal log for debugging
      console.debug('EOEvents nav-state refresh error:', error)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state])

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    setCurrentPage(1);
    fetchEvents({
      search: query || undefined,
      startDate: date ? new Date(date).toISOString() : undefined,
      type: type || undefined,
    }, 1);
  };

  // Auto-search as the user types (debounced) — no need to click Search
  const searchDebounce = useRef(null)
  useEffect(() => {
    // Skip on initial mount - initial fetch handles it
    if (isFirstQuery.current) {
      isFirstQuery.current = false;
      return;
    }
    
    // Clear any existing debounce
    if (searchDebounce.current) clearTimeout(searchDebounce.current)
    // Start new debounce
    searchDebounce.current = setTimeout(() => {
      setCurrentPage(1)
      fetchEvents({
        search: query || undefined,
        startDate: date ? new Date(date).toISOString() : undefined,
        type: type || undefined,
      }, 1)
    }, 450) // 450ms debounce

    return () => {
      if (searchDebounce.current) clearTimeout(searchDebounce.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  // Immediate fetch when type changes (no need to hit Search)
  const handleTypeChange = (e) => {
    const v = e?.target?.value ?? '';
    setType(v);
    setCurrentPage(1);
    fetchEvents({
      search: query || undefined,
      startDate: date ? new Date(date).toISOString() : undefined,
      type: v || undefined,
    }, 1);
  };

  // Auto-refetch when date changes (skip initial render)
  useEffect(() => {
    if (isFirstDate.current) {
      isFirstDate.current = false;
      return;
    }
    setCurrentPage(1);
    fetchEvents({
      search: query || undefined,
      startDate: date ? new Date(date).toISOString() : undefined,
      type: type || undefined,
    }, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  // Fetch when page changes (server-side pagination)
  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    fetchEvents({
      search: query || undefined,
      startDate: date ? new Date(date).toISOString() : undefined,
      type: type || undefined,
    }, newPage);
  };

  const navigate = useNavigate();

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
    <div className="min-h-screen flex transition-colors duration-300" style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-main)' }}>
      <Sidebar activeId={'Events'} onSelect={handleSidebarSelect} />

      <div className="flex-1 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text-main)' }}>Events</h2>
          <button
            onClick={() => navigate('/eventsoffice/archevents')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium"
          >
            View Archived Events
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
            {success}
          </div>
        )}

        <div className="mb-12 text-sm relative z-50">
          <SearchFilterBar
            absolute={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            dateValue={date}
            onDateChange={(e) => setDate(e.target.value)}
            typeValue={type}
            onTypeChange={handleTypeChange}
            onSubmit={handleSubmit}
            showSort={true}
            sortValue={sortValue}
            onSortChange={handleSortChange}
            placeholder="Search by event name, professor, location..."
            className="text-sm"
            style={{ width: 996, height: 44 }}
          />
        </div>

        {loading && <div style={{ color: 'var(--text-muted)' }}>Loading events...</div>}
        {events.length === 0 && !loading && (
          <div style={{ color: 'var(--text-muted)' }}>No upcoming or ongoing events found.</div>
        )}

        <div className="mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 justify-items-center">
            {events.map((ev) => (
                <div key={ev._id || ev.id} className="w-full flex justify-center">
                  <EventCard
                    event={ev}
                    onDeleted={(id) => {
                      setEvents((prev) => prev.filter((e) => (e._id || e.id) !== id));
                      // Refetch current page if we deleted the last item
                      if (events.length === 1 && currentPage > 1) {
                        handlePageChange(currentPage - 1);
                      }
                    }}
                    onArchived={(id) => {
                      setEvents((prev) => prev.filter((e) => (e._id || e.id) !== id));
                      setSuccess('Event archived successfully');
                      setTimeout(() => setSuccess(''), 3000);
                      // Refetch current page if we archived the last item
                      if (events.length === 1 && currentPage > 1) {
                        handlePageChange(currentPage - 1);
                      }
                    }}
                  />
                </div>
              ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                className="px-3 py-2 rounded-md disabled:opacity-40"
                style={{ backgroundColor: 'var(--card-bg)', color: 'var(--text-main)', border: '1px solid var(--border-color)' }}
                onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1 || loading}
              >
                Prev
              </button>
              <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Page {currentPage} of {totalPages}
              </div>
              <button
                className="px-3 py-2 rounded-md disabled:opacity-40"
                style={{ backgroundColor: 'var(--card-bg)', color: 'var(--text-main)', border: '1px solid var(--border-color)' }}
                onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages || loading}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
