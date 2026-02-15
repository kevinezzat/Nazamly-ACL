import React from 'react';
import { FaHeart, FaRegHeart } from 'react-icons/fa'
import { addFavorite, removeFavorite } from '../../services/favoritesService'
import defaultImg from '../../assets/landing.png';
import useAuth from '../../hooks/useAuth';
import { applyToBazaar } from '../../services/vendorService';
import { deleteEvent, updateEventRestrictions, archiveEvent } from '../../services/eventsService';
import { useNavigate } from 'react-router-dom';
import { PencilSquareIcon, TrashIcon, ArchiveBoxIcon } from '@heroicons/react/20/solid';
import DetailsButton from '../RegisteredEvents/DetailsButton';

/**
 * Fixed-size Event Card matching the provided spec
 * Supports multiple event shapes via graceful fallbacks.
 */
const EventCard = ({ 
  event = {}, 
  onDeleted, 
  onCancelled, 
  onArchived, 
  onRegister, 
  isRegistered,
  isFull,
  isOnWaitlist,
  waitlistPosition,
  onJoinWaitlist,
  onLeaveWaitlist
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  // Field fallbacks for flexibility across data sources
  const heroImg = event.heroImage?.url || (typeof event.heroImage === 'string' ? event.heroImage : null);
  const img = heroImg || event.image || event.cover || event.imageUrl || defaultImg;
  const title = event.name || event.title || 'Untitled Event';
  const location = event.location || event.venue || '';
  const type = event.type || event.category || 'Event';
  const description = event.description;
  const dateSource = event.startDate || event.startsAt || event.date || event.start_time || null;
  const d = dateSource ? new Date(dateSource) : null;
  const endDateSource = event.endDate || event.endsAt || event.end_time || null;
  const e = endDateSource ? new Date(endDateSource) : null;
  const month = d ? d.toLocaleString('en-US', { month: 'short' }).toUpperCase() : '';
  const day = d ? String(d.getDate()) : '';

  // Registration deadline & professor details mapping
  const regDeadlineRaw = event.registrationDeadline || event.registerBy || event.deadline || null;
  const regDeadline = regDeadlineRaw ? new Date(regDeadlineRaw) : null;
  const budget = typeof event.budget !== 'undefined' ? event.budget : undefined;
  const fundingSource = event.fundingSource || event.funding || null;
  const isWorkshopOrProfRelated = String(type).toLowerCase() === 'workshop' || !!event.professorName || (event.creator && (event.creator.role === 'Professor'));
  const isWorkshop = String(type).toLowerCase() === 'workshop' || String(event.category || '').toLowerCase() === 'workshop';
  const professorDisplay = (() => {
    if (event.professorName) return event.professorName;
    const c = event.creator || {};
    if (c && c.role === 'Professor') {
      const name = [c.firstName, c.lastName].filter(Boolean).join(' ').trim();
      return name || c.email || 'Professor';
    }
    return null;
  })();
  const faculty = event.faculty || event.department || null;

  // Robust booth type detection: considers both type and category, case/whitespace-insensitive
  const boothTypeString = [event.type, event.category]
    .filter(Boolean)
    .map(s => String(s).trim().toLowerCase())
    .join(' ');
  const isBoothType = /\bbooth(s)?\b/.test(boothTypeString);

  const [hovered, setHovered] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState('');
  const [isFavorite, setIsFavorite] = React.useState(!!(event && (event.isFavorite || event.__favorite)))
  const [favoriteObj, setFavoriteObj] = React.useState(event && event.__favorite ? event.__favorite : null)
  const [processingFav, setProcessingFav] = React.useState(false)
  const [cancelling, setCancelling] = React.useState(false)
  const [detailsOpen, setDetailsOpen] = React.useState(false)

  const handleCardClick = (e) => {
    // If clicking on an interactive element, do nothing (handled by stopPropagation usually, but good to be safe)
    if (e.target.closest('button') || e.target.closest('a') || e.target.closest('[role="button"]')) return;
    setDetailsOpen(true);
  }

  React.useEffect(() => {
    let mounted = true
    const initFav = async () => {
      const evId = event._id || event.id || (event && event.__favorite && event.__favorite.event && event.__favorite.event._id) || null
      if (!evId) return
      // Prefer explicit isFavorite flag from the event payload
      if (typeof event.isFavorite !== 'undefined') {
        setIsFavorite(!!event.isFavorite)
        // keep favoriteObj only if server provided it via __favorite
        if (event.__favorite) setFavoriteObj(event.__favorite)
        return
      }
      // If a favorite object is embedded, trust it
      if (event.__favorite) {
        setIsFavorite(true)
        setFavoriteObj(event.__favorite)
        return
      }
      // No runtime check: prefer server-provided `isFavorite` or embedded `__favorite`.
      // If neither is present, default remains false (no network call).
    }
    initFav()
    return () => { mounted = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event._id, event.id])

  // Vendor apply modal state
  const isVendor = user?.role === 'Vendor';
  const isBazaar = String(type).toLowerCase() === 'bazaar' || String(event.category || '').toLowerCase() === 'bazaar' || event.isBazaar;
  const [applyOpen, setApplyOpen] = React.useState(false);
  const MAX_ATTENDEES = 5;
  const [boothSize, setBoothSize] = React.useState('2x2');
  const [attendees, setAttendees] = React.useState([{ name: '', email: '' }]);
  const [submitting, setSubmitting] = React.useState(false);
  const [applyError, setApplyError] = React.useState('');
  const [applySuccess, setApplySuccess] = React.useState('');

  // Access restriction management (EventOffice only)
  // Roles available for restriction; EventOffice should not restrict Vendors
  const ROLES = user?.role === 'EventOffice'
    ? ['Student','Staff','TA','Professor']
    : ['Student','Staff','TA','Professor','Vendor'];
  const [restricted, setRestricted] = React.useState(Array.isArray(event.restrictedTo) ? event.restrictedTo.slice() : []);
  const [restrictOpen, setRestrictOpen] = React.useState(false);
  const [restrictDraft, setRestrictDraft] = React.useState(Array.isArray(event.restrictedTo) ? event.restrictedTo.slice() : []);
  const [restrictSaving, setRestrictSaving] = React.useState(false);
  const [restrictError, setRestrictError] = React.useState('');

  const onAddAttendee = () => { if (attendees.length < MAX_ATTENDEES) setAttendees([...attendees, { name: '', email: '' }]); };
  const onRemoveAttendee = (idx) => setAttendees(attendees.filter((_, i) => i !== idx));
  const onChangeAttendee = (idx, field, value) => { const next = attendees.slice(); next[idx] = { ...next[idx], [field]: value }; setAttendees(next); };
  const onSubmitApply = async (e) => {
    e?.preventDefault?.();
    setSubmitting(true); setApplyError(''); setApplySuccess('');
    try {
      const clean = attendees.map(a => ({ name: a.name?.trim(), email: a.email?.trim() })).filter(a => a.name || a.email).slice(0, MAX_ATTENDEES);
      const resp = await applyToBazaar(event._id || event.id, { attendees: clean, boothSize });
      if (resp.success) {
        setApplySuccess('Application submitted successfully');
        setTimeout(() => { setApplyOpen(false); setApplySuccess(''); }, 1200);
        setBoothSize('2x2'); setAttendees([{ name: '', email: '' }]);
      } else {
        setApplyError(resp.error || 'Failed to submit application');
      }
    } catch {
      setApplyError('Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  // Registration restriction: if user's role is in event.restrictedTo, treat as restricted
  const normalize = (r) => {
    const lower = String(r || '').toLowerCase().trim();
    return lower.endsWith('s') ? lower.slice(0, -1) : lower;
  };
  const restrictedRoles = Array.isArray(event.restrictedTo) ? event.restrictedTo.map(normalize) : [];
  const userRoleNorm = normalize(user?.role);
  const isRestrictedUser = !!userRoleNorm && restrictedRoles.includes(userRoleNorm);

  return (
    // Fixed width like in the spec
    <article className="w-[285px] cursor-pointer" onClick={handleCardClick}>
      <div
        className="group relative flex flex-col w-full min-h-[288px] h-auto overflow-hidden bg-white border border-slate-200 rounded-[4px] event-card transition-all duration-200 ease-out"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          border: hovered ? '2px solid #0022BA' : undefined,
          filter: hovered ? 'drop-shadow(6px 8px 0px #0022BA)' : undefined,
        }}
      >
        {/* Top image — EXACT 285 × 184 */}
        <div className="relative w-[285px] h-[184px] overflow-hidden">
          <img src={img} alt={title} className="w-full h-full object-cover" />

          {/* Status badge: UPCOMING / ONGOING / PAST */}
          {d ? (() => {
            const now = new Date();
            let label = 'PAST';
            let cls = 'bg-slate-700';
            if (e && !isNaN(e.getTime())) {
              if (now > e) {
                label = 'PAST';
                cls = 'bg-slate-700';
              } else if (now < d) {
                label = 'UPCOMING';
                cls = 'bg-indigo-600';
              } else {
                label = 'ONGOING';
                cls = 'bg-green-600';
              }
            } else {
              // No end date: treat as UPCOMING if before start, otherwise ONGOING
              if (now < d) {
                label = 'UPCOMING';
                cls = 'bg-indigo-600';
              } else {
                label = 'ONGOING';
                cls = 'bg-green-600';
              }
            }
            return (
              <span className={`absolute top-3 left-3 text-xs px-2 py-1 rounded text-white ${cls}`}>
                {label}
              </span>
            );
          })() : null}

          {/* Restriction badge: show under the status badge (left) so it doesn't overlap hover icons */}
          {Array.isArray(restricted) && restricted.length > 0 && (
            <span title={`Restricted to: ${restricted.join(', ')}`} className="absolute top-12 left-3 text-xs px-2 py-1 rounded bg-amber-600 text-white">
              Restricted
            </span>
          )}

          {/* Hover overlay actions */}
          <div className="absolute inset-0 flex items-start justify-end p-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="flex gap-2 items-center">
              <div onClick={(e) => e.stopPropagation()}>
                <DetailsButton event={event} onArchived={onArchived} onDelete={onDeleted} isOpen={detailsOpen} onClose={() => setDetailsOpen(false)} />
              </div>

              {/* Cancel Registration (Registered Events Page) */}
              {onCancelled && (
                <button
                  title="Cancel Registration"
                  aria-label="Cancel Registration"
                  disabled={cancelling}
                  onClick={async (e) => {
                    e.stopPropagation();
                    const sure = window.confirm('Are you sure you want to cancel your registration? Refunds will be credited to your wallet.');
                    if (!sure) return;
                    setCancelling(true);
                    try {
                      await onCancelled(event._id || event.id);
                    } finally {
                      setCancelling(false);
                    }
                  }}
                  className="bg-red-600/80 hover:bg-red-600 text-white px-2 py-1 rounded text-xs"
                >
                  {cancelling ? '...' : 'Cancel'}
                </button>
              )}



              {/* Admin: Delete any event */}
              {user?.role === 'Admin' && (
                <button
                  title="Delete"
                  aria-label="Delete event"
                  disabled={deleting}
                  onClick={async (e) => {
                    e.stopPropagation();
                    setDeleteError('');
                    const id = event._id || event.id;
                    if (!id) return;
                    const sure = window.confirm('Delete this event? This cannot be undone.');
                    if (!sure) return;
                    try {
                      setDeleting(true);
                      const resp = await deleteEvent(id);
                      if (resp?.success) {
                        if (onDeleted) onDeleted(id);
                      } else {
                        setDeleteError(resp?.error || 'Failed to delete');
                      }
                    } catch (err) {
                      setDeleteError(err?.message || 'Failed to delete');
                    } finally {
                      setDeleting(false);
                    }
                  }}
                  className="overlay-btn p-1 rounded disabled:opacity-60"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              )}





              {/* Favorite toggle - Hide for EventOffice and Admin */}
              {user?.role !== 'EventOffice' && user?.role !== 'Admin' && (
                <button
                  onClick={async (e) => {
                    e.stopPropagation();
                    if (processingFav) return;
                    setProcessingFav(true);
                    try {
                      const evId = event._id || event.id || (event && event.__favorite && event.__favorite.event && event.__favorite.event._id) || null
                      if (!evId) throw new Error('Missing event id')
                      if (isFavorite) {
                        const res = await removeFavorite(evId)
                        if (res?.success) {
                          setIsFavorite(false)
                          setFavoriteObj(null)
                          window.dispatchEvent(new CustomEvent('favoritesChanged', { detail: { eventId: evId, isFavorite: false } }))
                        }
                      } else {
                        const res = await addFavorite(evId, event)
                        if (res?.success) {
                          setIsFavorite(true)
                          setFavoriteObj(res.favorite || null)
                          window.dispatchEvent(new CustomEvent('favoritesChanged', { detail: { eventId: evId, isFavorite: true, favorite: res.favorite || null } }))
                        }
                      }
                    } catch (err) {
                      console.error('Favorite toggle failed', err)
                    } finally {
                      setProcessingFav(false)
                    }
                  }}
                  className="bg-white/10 hover:bg-white/20 text-white p-2 rounded-full text-sm"
                  aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                >
                  {isFavorite ? <FaHeart className="text-rose-400" /> : <FaRegHeart />}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Restrict popover (EventOffice only) */}
        {user?.role === 'EventOffice' && restrictOpen && (
          <div className="absolute top-12 right-2 z-20 bg-white border border-slate-200 rounded shadow-md p-3 w-56" onClick={(e) => e.stopPropagation()}>
            <div className="text-xs font-medium text-slate-700 mb-2">Restrict access to</div>
            <div className="flex flex-col gap-1 max-h-32 overflow-auto pr-1">
              {ROLES.map(r => (
                <label key={r} className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="form-checkbox h-4 w-4"
                    checked={Array.isArray(restrictDraft) && restrictDraft.includes(r)}
                    onChange={() => {
                      setRestrictDraft(prev => {
                        const cur = Array.isArray(prev) ? prev.slice() : [];
                        const i = cur.indexOf(r);
                        if (i === -1) cur.push(r); else cur.splice(i,1);
                        return cur;
                      })
                    }}
                  />
                  {r}
                </label>
              ))}
            </div>
            {restrictError && <div className="text-xs text-red-600 mt-2">{restrictError}</div>}
            <div className="flex items-center justify-end gap-2 mt-3">
              <button
                className="text-xs px-2 py-1 rounded border border-slate-400 text-slate-700 bg-slate-100 hover:bg-slate-200"
                onClick={() => setRestrictOpen(false)}
              >
                Cancel
              </button>
              <button
                className="text-xs px-2 py-1 rounded text-white"
                style={{ backgroundColor: '#4F4CEE', opacity: restrictSaving ? 0.8 : 1 }}
                disabled={restrictSaving}
                onClick={async () => {
                  try {
                    setRestrictSaving(true);
                    setRestrictError('');
                    const id = event._id || event.id;
                    if (!id) throw new Error('Missing event id');
                    const resp = await updateEventRestrictions(id, restrictDraft);
                    if (!resp?.success) throw new Error(resp?.error || 'Failed to update restrictions');
                    setRestricted(Array.isArray(restrictDraft) ? restrictDraft.slice() : []);
                    setRestrictOpen(false);
                  } catch (err) {
                    setRestrictError(err?.message || 'Failed to update restrictions');
                  } finally {
                    setRestrictSaving(false);
                  }
                }}
              >
                {restrictSaving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        )}

        {/* Bottom content fills the remaining height (288 - 184 = 104) */}
        <div className="flex flex-1">
          {/* Date block like the Figma */}
          <div className="w-[52px] flex flex-col items-center justify-center border-r border-slate-200">
            <div className="text-[10px] font-medium tracking-widest text-slate-500">
              {month || '--'}
            </div>
            <div className="text-lg leading-none font-bold mt-1 text-slate-900">
              {day || '–'}
            </div>
          </div>

          {/* Text content */}
          <div className="flex-1 p-3 flex flex-col min-w-0">
            <h3 className="text-sm font-semibold leading-snug line-clamp-2 font-brand card-title text-slate-900">
              {title}
            </h3>

            <div className="text-xs mt-1 truncate text-slate-500">
              {type}
              {location ? ` • ${location}` : ''}
            </div>

            {/* Inline quick details */}
            {(professorDisplay || regDeadline) && (
              <div className="mt-1 text-[11px] space-y-0.5 text-slate-500">
                {professorDisplay && (
                  <div className="truncate"><span className="text-slate-500">Professor:</span> {professorDisplay}</div>
                )}
                {regDeadline && !isNaN(regDeadline.getTime()) && (
                  <div className="truncate"><span className="text-slate-500">Register by:</span> {regDeadline.toLocaleString()}</div>
                )}
              </div>
            )}

            {description && (
              <p className="mt-auto text-xs line-clamp-1 text-slate-500">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* Details are now displayed in a modal via DetailsButton; inline expandable panel removed */}
        
        {/* Slide-out Action Section */}
        <div className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] transition-[grid-template-rows] duration-300 ease-out">
          <div className="overflow-hidden">
            {onRegister && !isFull && !isOnWaitlist && (
              <div className="p-3 pt-0">
                <button
                  className={`w-full py-2 rounded text-sm font-medium text-white transition-colors ${(isRegistered || isRestrictedUser) ? 'bg-slate-400 cursor-not-allowed' : 'bg-[#8B5CF6] hover:bg-[#7c4dff]'}`}
                  disabled={isRegistered || isRestrictedUser}
                  onClick={(e) => { e.stopPropagation(); if (!isRestrictedUser) onRegister(); }}
                >
                  {isRegistered ? 'Registered' : (isRestrictedUser ? 'Restricted' : 'Register')}
                </button>
              </div>
            )}
            {/* Waitlist button when event is full */}
            {isFull && !isRegistered && onJoinWaitlist && !isOnWaitlist && (
              <div className="p-3 pt-0">
                <button
                  className="w-full py-2 rounded text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 transition-colors"
                  onClick={(e) => { e.stopPropagation(); onJoinWaitlist(); }}
                >
                  Join Waitlist
                </button>
              </div>
            )}
            {/* Leave waitlist button when on waitlist */}
            {isOnWaitlist && onLeaveWaitlist && (
              <div className="p-3 pt-0">
                <button
                  className="w-full py-2 rounded text-sm font-medium text-white bg-slate-500 hover:bg-slate-600 transition-colors"
                  onClick={(e) => { e.stopPropagation(); onLeaveWaitlist(); }}
                >
                  Leave Waitlist {waitlistPosition ? `(#${waitlistPosition})` : ''}
                </button>
              </div>
            )}
             {isVendor && isBazaar && (
                <div className="p-3 pt-0">
                <button
                  onClick={(e) => { e.stopPropagation(); setApplyOpen(true); }}
                  className="w-full py-2 rounded text-sm font-medium text-white bg-[#8B5CF6] hover:bg-[#7c4dff]"
                >
                  Apply
                </button>
                </div>
              )}
          </div>
        </div>
      </div>

      {/* Apply Modal for Vendors (Bazaar) */}
      {isVendor && isBazaar && applyOpen && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60" onClick={() => setApplyOpen(false)}>
          <div className="w-full max-w-lg border rounded-xl p-6" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--glass-border)', color: 'var(--text-main)' }} onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-semibold mb-4">Apply to {title}</h2>
            {applyError && <div className="mb-3 text-sm text-red-400">{applyError}</div>}
            {applySuccess && <div className="mb-3 text-sm text-green-400">{applySuccess}</div>}

            <form onSubmit={onSubmitApply} className="space-y-4">
              <div>
                <label className="block text-sm mb-1">Booth size</label>
                <select value={boothSize} onChange={(e) => setBoothSize(e.target.value)} className="w-full px-3 py-2 rounded focus:outline-none" style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--glass-border)', color: 'var(--text-main)' }}>
                  <option value="2x2">2x2</option>
                  <option value="4x4">4x4</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm">Attendees (max {MAX_ATTENDEES})</label>
                  {attendees.length < MAX_ATTENDEES && (
                    <button type="button" onClick={onAddAttendee} className="text-xs text-[#4F4CEE] hover:underline">Add attendee</button>
                  )}
                </div>

                <div className="space-y-2 max-h-60 overflow-auto pr-1">
                  {attendees.map((a, idx) => (
                    <div key={idx} className="grid grid-cols-1 md:grid-cols-5 gap-2 items-center">
                      <input type="text" value={a.name} onChange={(e) => onChangeAttendee(idx, 'name', e.target.value)} placeholder="Name" className="md:col-span-2 px-3 py-2 rounded focus:outline-none" style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--glass-border)', color: 'var(--text-main)' }} />
                      <input type="email" value={a.email} onChange={(e) => onChangeAttendee(idx, 'email', e.target.value)} placeholder="Email" className="md:col-span-3 px-3 py-2 rounded focus:outline-none" style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--glass-border)', color: 'var(--text-main)' }} />
                      {attendees.length > 1 && (
                        <button type="button" onClick={() => onRemoveAttendee(idx)} className="text-xs text-red-300 hover:text-red-200">Remove</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" onClick={() => setApplyOpen(false)} className="px-4 py-2 rounded border border-[#4F4CEE] hover:bg-[#4F4CEE]/10" style={{ color: 'var(--text-main)', boxShadow: '0 0 0 1px rgba(79,76,238,0.2) inset' }}>Cancel</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 rounded text-white" style={{ backgroundColor: '#4F4CEE', opacity: submitting ? 0.8 : 1 }}>
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </article>
  );
};

export default EventCard;
