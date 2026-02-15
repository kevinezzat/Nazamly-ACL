import { motion } from 'framer-motion';
import { useRef, useState } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import EventCard from './EventCard';
import SectionHeader from './SectionHeader';
import useEvents from '../../hooks/useEvents';
import useAuth from '../../hooks/useAuth';
import { checkRegistration } from '../../services/registrationsService';
import RegisterEventModal from '../events/RegisterEventModal';

/**
 * BrowseArts Section
 * Displays art events in a horizontally scrollable list
 */
const BrowseArts = () => {
  const scrollRef = useRef(null);

  // Fetch published events; adjust filters when specific art categorization exists
  const { events: artEvents = [], loading, error } = useEvents({
    status: 'Published',
    sortBy: 'startDate',
    sortOrder: 'asc',
    limit: 12,
    page: 1,
  });

  // Registration + details modal state
  const { user, isAuthenticated } = useAuth();
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [registrationStatus, setRegistrationStatus] = useState({});

  const eligibleToRegister = (ev) => {
    if (!isAuthenticated) return false;
    const role = user?.role;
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

  return (
    <section className="py-16 bg-slate-900">
      <div className="container mx-auto px-4">
        <SectionHeader title="Browse Arts" viewAllLink="/events/arts" />

        {error && (
          <div className="text-red-300 text-sm mb-4">{error}</div>
        )}

        {loading ? (
          <div className="text-white/80">Loading events...</div>
        ) : (
          <div className="relative group">
            {/* Left Scroll Button */}
            <button
              onClick={() => scroll('left')}
              className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/10 backdrop-blur-md hover:bg-white/20 text-white p-3 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              aria-label="Scroll left"
            >
              <FaChevronLeft />
            </button>

            {/* Right Scroll Button */}
            <button
              onClick={() => scroll('right')}
              className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/10 backdrop-blur-md hover:bg-white/20 text-white p-3 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              aria-label="Scroll right"
            >
              <FaChevronRight />
            </button>

            {/* Events Container */}
            <div
              ref={scrollRef}
              className="flex gap-6 overflow-x-auto scrollbar-hide scroll-smooth pb-4"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {artEvents.length === 0 ? (
                <div className="text-white/70">No events found.</div>
              ) : (
                artEvents.map((event, index) => (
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
                      onMouseEnter={() => ensureRegistrationStatus(event)}
                      style={{ width: 285 }}
                    >
                      {(() => { const tlc = String(event.type || event.category || '').toLowerCase(); const isTW = tlc === 'trip' || tlc === 'workshop'; return (
                      <div className="absolute inset-0 z-10 flex items-start justify-end p-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto">
                        <div className={`flex gap-2 items-center ${isTW ? 'mr-16' : ''}`}>
                          {/* Hide Details for Trip/Workshop; keep for others */}
                          {!(String(event.type || event.category || '').toLowerCase() === 'workshop' || String(event.type || event.category || '').toLowerCase() === 'trip') && (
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
        )}

        {/* Scroll Indicator Dots */}
        <div className="flex justify-center gap-2 mt-6">
          {Array.from({ length: Math.ceil((artEvents.length || 0) / 3) || 1 }).map((_, index) => (
            <div
              key={index}
              className="w-2 h-2 rounded-full bg-white/30 hover:bg-white/50 transition-colors cursor-pointer"
            />
          ))}
        </div>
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

export default BrowseArts;
