import { motion } from 'framer-motion';
import { useMemo, useRef, useState } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import EventCard from './EventCard';
import SectionHeader from './SectionHeader';
import useEvents from '../../hooks/useEvents';
import useAuth from '../../hooks/useAuth';
import { getUpcomingBazaars } from '../../services/vendorService';
import { useEffect} from 'react';
import { checkRegistration } from '../../services/registrationsService';
import RegisterEventModal from '../events/RegisterEventModal';

/**
 * UpcomingEvents Section
 * Displays upcoming events in a horizontally scrollable list
 */
const UpcomingEvents = ({ filterQuery = '', filterDate = '', filterType = '', sortBy = 'startDate', sortOrder = 'asc' }) => {
  const scrollRef = useRef(null);

  const { user } = useAuth();
  const [bazaars, setBazaars] = useState([])
  const [bLoading, setBLoading] = useState(false)
  const [bError, setBError] = useState(null)

  // Fetch upcoming published events sorted by startDate ascending for non-vendors
  // Memoize params so `useEvents` doesn't see a new object each render
  const params = useMemo(() => ({
    status: 'Published',
    sortBy: sortBy,
    sortOrder: sortOrder,
    limit: 12,
    page: 1,
    startDateFrom: new Date().toISOString(),
  }), [sortBy, sortOrder]);
  const { events: upcomingEventsRaw = [], loading, error } = useEvents(params);

  // If user is a Vendor, fetch bazaars via vendorService
  useEffect(() => {
    let mounted = true
    if (user?.role === 'Vendor') {
      setBLoading(true); setBError(null)
      getUpcomingBazaars({ limit: 12 })
        .then((r) => { if (!mounted) return; if (r.success) setBazaars(r.data || []); else setBError(r.error || 'Failed to load bazaars') })
        .catch((e) => { if (!mounted) return; setBError(e?.message || 'Failed to load bazaars') })
        .finally(() => { if (!mounted) return; setBLoading(false) })
    }
    return () => { mounted = false }
  }, [user])

  // Client-side filtering by query
  const upcomingEvents = useMemo(() => {
    const q = (filterQuery || '').trim().toLowerCase();
    const d = (filterDate || '').trim();
    const t = (filterType || '').trim().toLowerCase();

    const source = user?.role === 'Vendor' ? bazaars : upcomingEventsRaw

    return (source || []).filter((e) => {
      const name = (e.name || e.title || '').toLowerCase();
      const professor = (e.professorName || e.organizer || '').toLowerCase();
      const type = (e.type || e.category || '').toLowerCase();
      const location = (e.location || e.venue || '').toLowerCase();
      const dateStr = (e.startDate || e.date || '').slice(0, 10); // YYYY-MM-DD

      // text query match (if provided)
      const textOk = !q || name.includes(q) || professor.includes(q) || type.includes(q) || location.includes(q);
      // date match (if provided)
      const dateOk = !d || dateStr === d;
      // type match (if provided). Accept 'All' or empty as no filter
      const typeOk = !t || t === 'all' || type === t;

      return textOk && dateOk && typeOk;
    });
  }, [upcomingEventsRaw, filterQuery, filterDate, filterType, bazaars, user?.role]);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = 400;
      const newScrollPosition = direction === 'left'
        ? scrollRef.current.scrollLeft - scrollAmount
        : scrollRef.current.scrollLeft + scrollAmount;

      scrollRef.current.scrollTo({
        left: newScrollPosition,
        behavior: 'smooth',
      });
    }
  };

  // Registration helpers
  const { user: authUser, isAuthenticated } = useAuth();
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [registrationStatus, setRegistrationStatus] = useState({}); // id -> {checked,isRegistered}

  const eligibleToRegister = (ev) => {
    if (!isAuthenticated) return false;
  const role = authUser?.role;
    if (!['Student','Staff','TA','Professor'].includes(role)) return false;
    const t = ev.type || ev.category;
    return ['Workshop','Trip'].includes(t);
  };

  const ensureRegistrationStatus = async (ev) => {
    const id = ev._id || ev.id;
    if (!id || registrationStatus[id]?.checked) return;
    const res = await checkRegistration(id);
    setRegistrationStatus(s => ({ ...s, [id]: { checked: true, isRegistered: !!res.isRegistered } }));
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
    <section className="py-16">
      <div className="container mx-auto px-4">
        <SectionHeader title={user?.role === 'Vendor' ? 'Upcoming Bazaars' : 'Upcoming Events'} viewAllLink={user?.role === 'Vendor' ? '/bazaars' : '/events'} />

        {/* Show vendor-specific loading/error state or general events */}
        {user?.role === 'Vendor' ? (
          bError ? (
            <div className="text-red-300 text-sm mb-4">{bError}</div>
          ) : bLoading ? (
            <div className="text-white/80">Loading bazaars...</div>
          ) : (
            <>
              {/* Shared list rendering (bazaars) */}
              <div className="relative group">
                <button onClick={() => scroll('left')} className="absolute left-0 top-1/2 -translate-y-1/2 z-10 overlay-btn p-3 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300" aria-label="Scroll left"><FaChevronLeft /></button>
                <button onClick={() => scroll('right')} className="absolute right-0 top-1/2 -translate-y-1/2 z-10 overlay-btn p-3 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300" aria-label="Scroll right"><FaChevronRight /></button>

                <div ref={scrollRef} className="flex gap-6 overflow-x-auto scrollbar-hide scroll-smooth pb-4" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                  {upcomingEvents.length === 0 ? (
                    <div className="muted">No bazaars found.</div>
                  ) : (
                    upcomingEvents.map((event, index) => (
                      <motion.div key={event._id || event.id || index} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: index * 0.1 }} className="flex-none">
                        <EventCard event={event} />
                      </motion.div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex justify-center gap-2 mt-6">
                {Array.from({ length: Math.ceil((upcomingEvents.length || 0) / 3) || 1 }).map((_, index) => (
                  <div key={index} className="w-2 h-2 rounded-full opacity-30 hover:opacity-50 transition-opacity cursor-pointer" style={{ backgroundColor: 'var(--brand-border)' }} />
                ))}
              </div>
            </>
          )
        ) : (
          error ? (
            <div className="text-red-300 text-sm mb-4">{error}</div>
          ) : loading ? (
            <div className="text-white/80">Loading events...</div>
          ) : (
            <>
              <div className="relative group">
                <button onClick={() => scroll('left')} className="absolute left-0 top-1/2 -translate-y-1/2 z-10 overlay-btn p-3 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300" aria-label="Scroll left"><FaChevronLeft /></button>
                <button onClick={() => scroll('right')} className="absolute right-0 top-1/2 -translate-y-1/2 z-10 overlay-btn p-3 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300" aria-label="Scroll right"><FaChevronRight /></button>

              {/* Events Container */}
              <div
                ref={scrollRef}
                className="flex gap-6 overflow-x-auto scrollbar-hide scroll-smooth pb-4"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {upcomingEvents.length === 0 ? (
                  <div className="muted">No events found.</div>
                ) : (
                  upcomingEvents.map((event, index) => (
                    <motion.div
                      key={event._id || event.id || index}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.5, delay: index * 0.1 }}
                      className="flex-none"
                    >
                      <div
                        className="relative group"
                        onMouseEnter={() => eligibleToRegister(event) && ensureRegistrationStatus(event)}
                        style={{ width: 285 }}
                      >
                        {(() => { const tlc = String(event.type || event.category || '').toLowerCase(); const isTW = tlc === 'trip' || tlc === 'workshop'; return (
                        <div className="absolute top-0 right-0 z-10 p-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                          <div className={`flex gap-2 items-center ${isTW ? 'mr-16' : ''} pointer-events-auto`}>
                            {!isTW && (
                              <button
                                className="px-2 py-1 rounded text-xs font-medium bg-white/10 hover:bg-white/20 text-white transition-colors"
                                onClick={(e) => { e.stopPropagation(); setSelectedEvent(event); setRegisterOpen(false); }}
                                aria-label="View details"
                              >
                                Details
                              </button>
                            )}
                            {eligibleToRegister(event) && (
                              <button
                                className={`px-2 py-1 rounded text-xs font-medium bg-white/10 hover:bg-white/20 text-white transition-colors ${registrationStatus[(event._id||event.id)]?.isRegistered ? 'cursor-not-allowed opacity-70' : ''}`}
                                disabled={registrationStatus[(event._id||event.id)]?.isRegistered}
                                onClick={(e) => { e.stopPropagation(); openRegister(event); }}
                                aria-label="Register for event"
                              >
                                {registrationStatus[(event._id||event.id)]?.isRegistered ? 'Registered' : 'Register'}
                              </button>
                            )}
                          </div>
                        </div>); })()}
                        <EventCard event={event} />
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>

              <div className="flex justify-center gap-2 mt-6">
                {Array.from({ length: Math.ceil((upcomingEvents.length || 0) / 3) || 1 }).map((_, index) => (
                  <div key={index} className="w-2 h-2 rounded-full opacity-30 hover:opacity-50 transition-opacity cursor-pointer" style={{ backgroundColor: 'var(--brand-border)' }} />
                ))}
              </div>
            </>
          )
        )}
      </div>
      {/* Details Modal (hidden while registration form is open) */}
      {selectedEvent && !registerOpen && (
        <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4" onClick={() => setSelectedEvent(null)}>
          <div className="w-full max-w-3xl bg-[rgba(13,16,36,0.95)] border border-white/10 rounded-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="relative w-full h-56 bg-black">
              <img src={selectedEvent.image || selectedEvent.cover} alt={selectedEvent.name} className="w-full h-full object-cover" />
              <button className="absolute top-3 right-3 bg-white/10 text-white px-3 py-1 rounded" onClick={() => setSelectedEvent(null)}>Close</button>
            </div>
            <div className="p-6 text-white">
              <h3 className="text-2xl font-semibold">{selectedEvent.name || selectedEvent.title}</h3>
              <div className="mt-1 text-white/70 text-sm">
                {(selectedEvent.type || selectedEvent.category) || 'Event'}
                {selectedEvent.location ? ` • ${selectedEvent.location}` : ''}
              </div>
              {selectedEvent.description && (
                <p className="mt-4 text-white/80">{selectedEvent.description}</p>
              )}

              <div className="mt-4 grid grid-cols-2 gap-4 text-sm text-white/80">
                <div>
                  <div className="text-white/60">Start</div>
                  <div>{selectedEvent.startDate ? new Date(selectedEvent.startDate).toLocaleString() : 'TBA'}</div>
                </div>
                <div>
                  <div className="text-white/60">End</div>
                  <div>{selectedEvent.endDate ? new Date(selectedEvent.endDate).toLocaleString() : 'TBA'}</div>
                </div>
                <div>
                  <div className="text-white/60">Price</div>
                  <div>{selectedEvent.price ?? 'Free'}</div>
                </div>
                <div>
                  <div className="text-white/60">Capacity</div>
                  <div>{selectedEvent.capacity ?? '—'}</div>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-3 flex-wrap">
                {eligibleToRegister(selectedEvent) && (
                  <button
                    className="px-4 py-2 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50"
                    disabled={registrationStatus[(selectedEvent._id||selectedEvent.id)]?.isRegistered}
                    onClick={(e) => { e.stopPropagation(); openRegister(selectedEvent); }}
                  >
                    {registrationStatus[(selectedEvent._id||selectedEvent.id)]?.isRegistered ? 'Registered' : 'Register'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <RegisterEventModal
        event={selectedEvent}
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        onRegistered={handleRegistered}
      />
    </section>
  );
};

export default UpcomingEvents;
