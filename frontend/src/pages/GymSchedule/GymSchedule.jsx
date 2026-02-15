import { useMemo, useState, useEffect } from "react";
import { useNavigate } from 'react-router-dom';
import { 
  getGymSchedule, 
  registerForSession, 
  cancelSessionRegistration, 
  getMyRegistrations,
  deleteGymSession
} from "../../services/gymService";
import EventCard from "../../components/RegisteredEvents/EventCard";
import SessionCard from "../../components/gym/SessionCard";
import MonthPicker from "../../components/ui/MonthPicker";
import ConfirmationModal from "../../components/ui/ConfirmationModal";
import useAuth from "../../hooks/useAuth";
import { toast } from 'react-hot-toast';
import "./GymSchedule.css";

const TYPES = [
  "all",
  "yoga",
  "pilates",
  "aerobics",
  "zumba",
  "cross circuit",
  "kick-boxing",
];

function toMonthStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function GymSchedule() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [month, setMonth] = useState(toMonthStr());
  const [type, setType] = useState("all");
  const [page, setPage] = useState(1);
  
  const [sessions, setSessions] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]); // Array of registered session IDs
  
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(null); // ID of session being acted upon
  const [error, setError] = useState(null);
  const [apiNotReady, setApiNotReady] = useState(false);

  // Admin/EventOffice state
  const [deletingId, setDeletingId] = useState(null);
  
  // Confirmation modals state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [sessionToCancel, setSessionToCancel] = useState(null);

  const ITEMS_PER_PAGE = 8; // match Events page (2 rows x 4 columns on large screens)

  const isEventOffice = user?.role === 'EventOffice' || user?.role === 'Admin';
  
  // Fetch sessions when month changes (or initial)
  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      setLoading(true); 
      setError(null); 
      setApiNotReady(false);
      
      try {
        // Parallel fetch if not EventOffice
        const promises = [getGymSchedule({ month })];
        if (user && !isEventOffice) {
          promises.push(getMyRegistrations({ limit: 100 }));
        }

        const results = await Promise.all(promises);
        const scheduleRes = results[0];
        const regRes = results[1];

        if (!active) return;

        // Handle Schedule
        if (scheduleRes.notReady) {
          setApiNotReady(true);
          setSessions([]);
        } else if (scheduleRes.success) {
          const sorted = scheduleRes.items.slice().sort((a,b)=> new Date(a.startsAt)-new Date(b.startsAt));
          setSessions(sorted);
        } else {
          setError(scheduleRes.message || 'Failed to load sessions');
          setSessions([]);
        }

        // Handle Registrations
        if (regRes && regRes.success) {
          const regIds = regRes.registrations
            .filter(r => r.status === 'Registered')
            .map(r => r.gymSession?._id || r.gymSession || r.session?._id || r.session)
            .filter(Boolean);
          setMyRegistrations(regIds);
        }

      } catch(e) {
        if (!active) return;
        setApiNotReady(true);
        setError(e.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchData();
    return () => { active = false };
  }, [month, user, isEventOffice]);

  const handleRegister = async (sessionId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    
    setActionLoading(sessionId);
    const userData = {
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      universityId: user.universityId,
      role: user.role
    };

    const res = await registerForSession(sessionId, userData);
    
    if (res.success) {
      toast.success('Registered successfully! Points will be awarded when registration closes (1 hour before session).', {
        duration: 6000,
      });
      
      setMyRegistrations(prev => [...prev, sessionId]);
    } else {
      toast.error(res.message || 'Registration failed');
    }
    setActionLoading(null);
  };

  const handleCancel = (sessionId) => {
    setSessionToCancel(sessionId);
    setShowCancelModal(true);
  };

  const confirmCancel = async () => {
    const sessionId = sessionToCancel;
    setShowCancelModal(false);
    setSessionToCancel(null);
    
    setActionLoading(sessionId);
    const res = await cancelSessionRegistration(sessionId);
    
    if (res.success) {
      toast.success('Registration cancelled');
      
      setMyRegistrations(prev => prev.filter(id => id !== sessionId));
    } else {
      toast.error(res.message || 'Cancellation failed');
    }
    setActionLoading(null);
  };

  // Admin Actions
  const handleDeleteClick = (session) => {
    setSessionToDelete(session);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    const session = sessionToDelete;
    setShowDeleteModal(false);
    setSessionToDelete(null);
    
    setDeletingId(session.id);
    const res = await deleteGymSession(session.id);
    
    if (res.success) {
      toast.success('Session deleted');
      setSessions(prev => prev.filter(s => s.id !== session.id));
    } else {
      toast.error(res.message || 'Failed to delete session');
    }
    setDeletingId(null);
  };

  const list = useMemo(() => {
    if (type === 'all') return sessions;
    return sessions.filter(s => (s.type||'').toLowerCase() === type.toLowerCase());
  }, [sessions, type]);

  // pagination metadata
  const pagination = useMemo(() => {
    const total = list.length;
    const pages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));
    const current = Math.min(Math.max(1, page), pages);
    return {
      total,
      limit: ITEMS_PER_PAGE,
      pages,
      page: current,
      hasPrevPage: current > 1,
      hasNextPage: current < pages,
    };
  }, [list, page]);

  // when month or type changes, reset to page 1
  useEffect(() => setPage(1), [month, type]);

  const paged = useMemo(() => {
    const start = (pagination.page - 1) * ITEMS_PER_PAGE;
    return list.slice(start, start + ITEMS_PER_PAGE);
  }, [list, pagination.page]);

  const goPage = (p) => {
    const last = Math.max(1, pagination.pages || 1);
    const next = Math.min(Math.max(1, p), last);
    setPage(next);
  }

  return (
    <div className="gym-schedule-page bg-var text-text-var">
      <section className="gs-hero">
        <div className="gs-hero__inner">
          <h1 className="text-var font-brand">Gym schedule</h1>
          <p className="muted">
            Browse this month’s sessions: Yoga, Pilates, Aerobics, Zumba, Cross-circuit, Kick-boxing.
          </p>
        </div>
      </section>

      <div className="container gs-controls">
        <div className="left">
          <label className="muted" htmlFor="month">Month</label>
          <MonthPicker
            value={month}
            onChange={(val) => setMonth(val || toMonthStr())}
            className=""
          />
        </div>

        <div className="right">
          {TYPES.map((t) => (
            <button
              key={t}
              className={`pill ${type === t ? "active" : ""}`}
              onClick={() => setType(t)}
            >
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="container">
        {apiNotReady && !loading && (
          <p className="muted" style={{ padding: "24px 0 64px" }}>Gym sessions API not ready — no data shown.</p>
        )}
        {error && !apiNotReady && (
          <p className="text-red-400 text-sm" style={{ padding: "12px 0" }}>{error}</p>
        )}
        {loading && (
          <p className="muted" style={{ padding: "24px 0 64px" }}>Loading sessions...</p>
        )}
        {!loading && !apiNotReady && list.length === 0 ? (
          <p className="muted" style={{ padding: "24px 0 64px" }}>No sessions found for this month.</p>
        ) : (!loading && !apiNotReady && list.length > 0 && (
          <div className="mt-6 gs-cards">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 justify-items-center">
              {paged.map((s) => {
                if (isEventOffice) {
                  // EventOffice View: EventCard with Edit/Delete
                  const cap = (str) => (str ? String(str).charAt(0).toUpperCase() + String(str).slice(1) : 'Gym');
                  const typeTitle = cap(s.type);
                  const sd = s.date ? new Date(s.date) : (s.startDate ? new Date(s.startDate) : (s.startsAt ? new Date(s.startsAt) : null));
                  let endIso;
                  if (sd && !isNaN(sd.getTime()) && s.durationMinutes) {
                    endIso = new Date(sd.getTime() + Number(s.durationMinutes) * 60000).toISOString();
                  }
                  const cardEvent = {
                    id: s.id,
                    name: `${typeTitle} Session`,
                    type: 'GymSession',
                    location: typeTitle,
                    startDate: s.date || s.startDate || s.startsAt,
                    endDate: endIso || s.endDate || s.endsAt,
                    description: `${typeTitle} session lasting ${s.durationMinutes} minutes`,
                    capacity: typeof s.maxParticipants !== 'undefined' ? s.maxParticipants : s.capacity,
                  };

                  const actions = [
                    {
                      icon: 'edit',
                      label: 'Edit',
                      onClick: () => navigate(`/eventsoffice/creategym?edit=${encodeURIComponent(s.id)}`),
                    },
                    {
                      icon: 'trash',
                      label: 'Delete',
                      onClick: () => handleDeleteClick(s),
                      disabled: deletingId === s.id,
                      className: 'bg-red-500/80 hover:bg-red-600 text-white px-2 py-1 rounded text-xs'
                    }
                  ];

                  return (
                    <EventCard 
                      key={s.id} 
                      event={cardEvent} 
                      actions={actions}
                      showFavorite={!isEventOffice}
                    />
                  );
                } else {
                  // User View: SessionCard with Register/Cancel
                  const isRegistered = myRegistrations.includes(s.id);
                  let status = 'available';
                  if (isRegistered) status = 'registered';
                  // Note: 'full' status would require current participant count from API
                  
                  return (
                    <SessionCard 
                      key={s.id} 
                      session={s}
                      status={status}
                      onRegister={handleRegister}
                      onCancel={handleCancel}
                      loading={actionLoading === s.id}
                    />
                  );
                }
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="container mt-6 flex items-center justify-center gap-3 gym-pagination">
        {!apiNotReady && list.length > 0 && (
          <>
            <button
              onClick={() => goPage(pagination.page - 1)}
              disabled={!pagination.hasPrevPage}
              className="px-3 py-1 overlay-btn disabled:opacity-50 rounded"
              aria-label="Previous page"
            >
              Prev
            </button>
            <span className="px-3 py-1 panel-surface rounded text-sm card-text">
              Page {pagination.page} / {pagination.pages}
            </span>
            <button
              onClick={() => goPage(pagination.page + 1)}
              disabled={!pagination.hasNextPage}
              className="px-3 py-1 overlay-btn disabled:opacity-50 rounded"
              aria-label="Next page"
            >
              Next
            </button>
          </>
        )}
      </div>

      {/* Delete Session Confirmation Modal */}
      <ConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSessionToDelete(null);
        }}
        onConfirm={confirmDelete}
        title="Delete Gym Session"
        message={`Are you sure you want to delete "${sessionToDelete?.title || sessionToDelete?.type}"? This action cannot be undone.`}
      />

      {/* Cancel Registration Confirmation Modal */}
      <ConfirmationModal
        isOpen={showCancelModal}
        onClose={() => {
          setShowCancelModal(false);
          setSessionToCancel(null);
        }}
        onConfirm={confirmCancel}
        title="Cancel Registration"
        message="Are you sure you want to cancel your registration for this session?"
      />
    </div>
  );
}