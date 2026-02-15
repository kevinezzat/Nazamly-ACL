import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import HeroSection from '../../components/landing/HeroSection';
import { SearchFilterBar } from '../../components/ui';
import EventCard from '../../components/landing/EventCard';
import { getEvents } from '../../services/eventsService';
import { checkRegistration } from '../../services/registrationsService';
import { checkWaitlistStatus, joinWaitlist, leaveWaitlist } from '../../services/waitlistService';
import RegisterEventModal from '../../components/events/RegisterEventModal';
import PostRegistrationModal from '../../components/auth/PostRegistrationModal';
import useAuth from '../../hooks/useAuth';
// date formatting not needed here; EventCard handles its own display

// We render EventCard in a grid below; EventRow kept for reference but unused.

const Events = () => {
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [date, setDate] = useState('');
  const [type, setType] = useState('');
  const [sortValue, setSortValue] = useState('startDate_asc');
  const [sortBy, setSortBy] = useState('startDate');
  const [sortOrder, setSortOrder] = useState('asc');

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 8; // server-side pagination limit
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [registrationStatus, setRegistrationStatus] = useState({}); // eventId -> {checked, isRegistered}
  const [showPostRegModal, setShowPostRegModal] = useState(false);
  const [waitlistStatus, setWaitlistStatus] = useState({}); // eventId -> {checked, isOnWaitlist, position}
  const { user, isAuthenticated } = useAuth();
  const debounceMs = 300;

  const fetchEvents = async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        status: 'Published',
        sortBy: sortBy,
        sortOrder: sortOrder,
        limit: itemsPerPage,
        page: page,
      };

      const searchText = (query || '').trim();
      
      if (searchText) {
        params.search = searchText;
      }

      if (type) params.type = type;

      if (date) {
        const d = new Date(date); // YYYY-MM-DD input becomes local midnight
        const startOfDay = new Date(d);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(d);
        endOfDay.setHours(23, 59, 59, 999);
        params.startDateFrom = startOfDay.toISOString();
        params.startDateTo = endOfDay.toISOString();
      } else {
        // Only default to showing upcoming events when no explicit search is provided.
        const hasFreeTextSearch = !!searchText;
        if (!hasFreeTextSearch) {
          params.startDateFrom = new Date().toISOString();
        }
      }

      if (import.meta.env && import.meta.env.DEV) {
        console.debug('[Events] fetchEvents params:', params);
      }
      const { items, meta } = await getEvents(params, { useCache: false });
      setEvents(items || []);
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

  // Debounced fetch: runs on mount and whenever query/date/type/sort change
  useEffect(() => {
    // Reset to first page on filter change
    setCurrentPage(1);

    const handle = setTimeout(() => {
      fetchEvents(1);
    }, debounceMs);

    return () => clearTimeout(handle);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, date, type, sortBy, sortOrder]);

  // Check for new registration query param and show modal
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const isNewRegistration = urlParams.get('newRegistration') === 'true';
    
    if (isNewRegistration && isAuthenticated && user?._id) {
      // Check if user has already connected calendar (don't show if already connected)
      if (!user.googleCalendarConnected) {
        setShowPostRegModal(true);
      }
      // Clear the query param
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [location, isAuthenticated, user]);

  // reset page if events list changes and current page becomes out of range
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) setCurrentPage(1);
  }, [totalPages, currentPage]);

  const handleSubmit = (e) => {
    // Searching happens automatically as you type/select filters
    e?.preventDefault?.();
  };

  const handleSortChange = (value, newSortBy, newSortOrder) => {
    setSortValue(value);
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
  };

  // Removed separate effect for date/type — handled by the single debounced effect above

  // No-op: Details modal triggered inline via selectedEvent setter
  const eligibleToRegister = (ev) => {
    if (!isAuthenticated) return false;
    const role = user?.role;
    if (!['Student','Staff','TA','Professor'].includes(role)) return false;
    const t = ev.type || ev.category;
    // Disallow registration if user's role is in restrictedTo
    const normalize = (r) => {
      const lower = String(r || '').toLowerCase().trim();
      return lower.endsWith('s') ? lower.slice(0, -1) : lower;
    };
    const restricted = Array.isArray(ev.restrictedTo) ? ev.restrictedTo.map(normalize) : [];
    const userRoleNorm = normalize(role);
    const isRestrictedUser = !!userRoleNorm && restricted.includes(userRoleNorm);
    if (isRestrictedUser) return false;
    return ['Workshop','Trip'].includes(t);
  };

  const ensureRegistrationStatus = async (ev) => {
    const id = ev._id || ev.id;
    if (!id || registrationStatus[id]?.checked) return;
    const res = await checkRegistration(id);
    setRegistrationStatus(s => ({ ...s, [id]: { checked: true, isRegistered: !!res.isRegistered } }));
  };

  const ensureWaitlistStatus = async (ev) => {
    const id = ev._id || ev.id;
    if (!id || waitlistStatus[id]?.checked) return;
    try {
      const res = await checkWaitlistStatus(id);
      // `checkWaitlistStatus` returns `{ success, isOnWaitlist, waitlistStatus }`
      setWaitlistStatus(s => ({ ...s, [id]: { checked: true, isOnWaitlist: !!res.isOnWaitlist, position: res.waitlistStatus?.position ?? null } }));
    } catch {
      // User not on waitlist or error - treat as not on waitlist
      setWaitlistStatus(s => ({ ...s, [id]: { checked: true, isOnWaitlist: false, position: null } }));
    }
  };

  const handleJoinWaitlist = async (ev) => {
    const id = ev._id || ev.id;
    try {
      // Immediately update local state to show user is on waitlist
      setWaitlistStatus(s => ({ ...s, [id]: { checked: true, isOnWaitlist: true, position: null } }));
      
      const result = await joinWaitlist(id);
      if (result.success) {
        alert(result.message || 'Successfully joined waitlist!');
        // Refresh to get actual position
        await ensureWaitlistStatus(ev);
      } else {
        // Revert on failure
        setWaitlistStatus(s => ({ ...s, [id]: { checked: true, isOnWaitlist: false, position: null } }));
        alert(result.message || 'Failed to join waitlist');
      }
    } catch (err) {
      console.error('Failed to join waitlist:', err);
      // Revert on error
      setWaitlistStatus(s => ({ ...s, [id]: { checked: true, isOnWaitlist: false, position: null } }));
      alert('Failed to join waitlist. Please try again.');
    }
  };

  const handleLeaveWaitlist = async (ev) => {
    const id = ev._id || ev.id;
    try {
      const result = await leaveWaitlist(id);
      if (result.success) {
        setWaitlistStatus(s => ({ ...s, [id]: { checked: true, isOnWaitlist: false, position: null } }));
        alert(result.message || 'Successfully left waitlist');
      } else {
        alert(result.message || 'Failed to leave waitlist');
      }
    } catch (err) {
      console.error('Failed to leave waitlist:', err);
      alert('Failed to leave waitlist. Please try again.');
    }
  };

  const openRegister = async (ev) => {
    await ensureRegistrationStatus(ev);
    setSelectedEvent(ev);
    setRegisterOpen(true);
  };

  const handleRegistered = (registration) => {
    const id = (registration?.event?._id) || selectedEvent?._id || selectedEvent?.id;
    if (id) {
      setRegistrationStatus(s => ({ ...s, [id]: { checked: true, isRegistered: true } }));
    }
  };

  

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)' }}>
      <HeroSection />

      {/* Search bar centered between hero and content */}
      <div className="relative">
        <div className="absolute left-1/2 -translate-x-1/2 -mt-10 z-20">
          <SearchFilterBar
            absolute={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            dateValue={date}
            onDateChange={(e) => setDate(e.target.value)}
            typeValue={type}
            onTypeChange={(e) => setType(e.target.value)}
            sortValue={sortValue}
            onSortChange={handleSortChange}
            onSubmit={handleSubmit}
            placeholder="Search by event name, professor, location..."
            style={{ width: 996, height: 69 }}
          />
        </div>
        <div className="h-16" />
      </div>

      <main className="container mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold card-text mb-6 font-brand">All upcoming events</h2>

        {loading && <div className="muted">Loading events...</div>}
        {error && <div className="text-red-400">{error}</div>}

        {/* Grid of EventCard with pagination */}
                {events.length === 0 && !loading && (
          <div className="muted">No upcoming events found.</div>
        )}

        <div className="mt-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 justify-items-center">
            {events.map((ev) => {
              const id = ev._id || ev.id;
              const regInfo = registrationStatus[id];
              const canRegister = eligibleToRegister(ev);
              const isReg = regInfo?.isRegistered;
              // Determine if Trip/Workshop to offset register overlay left (avoid overlap with card's Details)
              
              const waitInfo = waitlistStatus[id];
              // Use isOnWaitlist from event data (from API) or fall back to local state
              const isOnWaitlist = ev.isOnWaitlist !== undefined ? ev.isOnWaitlist : waitInfo?.isOnWaitlist;
              const waitlistPosition = waitInfo?.position;
              const eventFull = ev.capacity && ev.registrationCount >= ev.capacity;
              
              return (
                <div
                  key={id}
                  className="relative w-full flex flex-col items-center group"
                  onMouseEnter={() => {
                    if (canRegister) {
                      ensureRegistrationStatus(ev);
                      // Only check waitlist position if already on waitlist and position not fetched yet
                      if (ev.capacity && ev.isOnWaitlist && !waitInfo?.position) {
                        ensureWaitlistStatus(ev);
                      }
                    }
                  }}
                >
                  <EventCard
                  event={ev}
                  onRegister={canRegister ? () => openRegister(ev) : undefined}
                  isRegistered={isReg}
                  isOnWaitlist={isOnWaitlist}
                  waitlistPosition={waitlistPosition}
                  isFull={eventFull}
                  onJoinWaitlist={canRegister && !isReg && !isOnWaitlist ? () => handleJoinWaitlist(ev) : undefined}
                  onLeaveWaitlist={canRegister && isOnWaitlist ? () => handleLeaveWaitlist(ev) : undefined}
                  onDeleted={(id) => {
                    // Remove from list locally and adjust pagination if needed
                    setEvents((prev) => prev.filter((e) => (e._id || e.id) !== id))
                  }}
                />
                </div>
              );
            })}
          </div>

          {/* Pagination controls */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                className="px-3 py-2 rounded-md overlay-btn disabled:opacity-40"
                onClick={() => {
                  const newPage = Math.max(1, currentPage - 1);
                  setCurrentPage(newPage);
                  fetchEvents(newPage);
                }}
                disabled={currentPage === 1}
              >
                Prev
              </button>

              <div className="text-sm muted">Page {currentPage} of {totalPages}</div>

              <button
                className="px-3 py-2 rounded-md overlay-btn disabled:opacity-40"
                onClick={() => {
                  const newPage = Math.min(totalPages, currentPage + 1);
                  setCurrentPage(newPage);
                  fetchEvents(newPage);
                }}
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </main>

      <RegisterEventModal
        event={selectedEvent}
        open={registerOpen}
        onClose={() => { setRegisterOpen(false); setSelectedEvent(null); }}
        onRegistered={handleRegistered}
      />

      <PostRegistrationModal
        isOpen={showPostRegModal}
        onClose={() => setShowPostRegModal(false)}
        userId={user?._id}
      />
    </div>
  );
};

export default Events;
