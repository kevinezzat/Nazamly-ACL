import React, { useEffect, useState } from 'react';
import { FaQrcode } from 'react-icons/fa';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { XMarkIcon, ArchiveBoxIcon, DocumentTextIcon, PencilSquareIcon, TrashIcon, UsersIcon, LockClosedIcon } from '@heroicons/react/20/solid';
import EditRequestsSlideOver from '../../components/Professor/EditRequestsSlideOver'
import ParticipantsSlideOver from '../../components/Professor/ParticipantsSlideOver'
import { checkRegistration, rateEvent, commentEvent, cancelRegistration } from '../../services/registrationsService'
import { calculatePointsEarned } from '../../utils/rewardPointsUtils'
import toast from 'react-hot-toast'
import CommentsModal from '../../components/shared/CommentsModal'
import EventChatFeature from '../EventChat/EventChatFeature'
import defaultImg from '../../assets/landing.png';
import { archiveEvent, deleteEvent, updateEventRestrictions } from '../../services/eventsService';
import useAuth from '../../hooks/useAuth';

const DetailsButton = ({ event = {}, onArchived, onEdit, onDelete, showRating = false, isOpen, onClose }) => {
  const { user } = useAuth();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = typeof isOpen !== 'undefined' ? isOpen : internalOpen;
  const setOpen = typeof onClose !== 'undefined' ? (val) => { if(!val) onClose(); } : setInternalOpen;

  const [archiving, setArchiving] = useState(false);
  const [openEdits, setOpenEdits] = useState(false);
  const [openParticipants, setOpenParticipants] = useState(false);
  const location = useLocation();
  const showActions = location && typeof location.pathname === 'string' && location.pathname.startsWith('/professor');

  // Rating state
  const [isRegistered, setIsRegistered] = useState(false)
  const [registration, setRegistration] = useState(null)
  const [rating, setRating] = useState(0)
  const [ratingLoading, setRatingLoading] = useState(false)
  const [ratingError, setRatingError] = useState('')
  const [isEligibleToRate, setIsEligibleToRate] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [commentLoading, setCommentLoading] = useState(false)
  const [commentError, setCommentError] = useState('')
  const [commentSaved, setCommentSaved] = useState(false)
  const [openComments, setOpenComments] = useState(false)
  const [cancelling, setCancelling] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [generatingQR, setGeneratingQR] = useState(false);
  const [qrError, setQrError] = useState('');

  const navigate = useNavigate();
  const isEventOffice = user?.role === 'EventOffice';
  
  // Restrict state
  const [restrictOpen, setRestrictOpen] = useState(false);
  const [restricted, setRestricted] = useState(Array.isArray(event.restrictedTo) ? event.restrictedTo.slice() : []);
  const [restrictDraft, setRestrictDraft] = useState([]);
  const [restrictSaving, setRestrictSaving] = useState(false);
  const [restrictError, setRestrictError] = useState('');
  // Restriction role options; EventOffice cannot restrict Vendors
  const ROLES = user?.role === 'EventOffice'
    ? ['Student','Staff','TA','Professor']
    : ['Student','Staff','TA','Professor','Vendor'];

  const isWorkshop = String(event.type || '').toLowerCase() === 'workshop' || String(event.category || '').toLowerCase() === 'workshop';
  const boothTypeString = [event.type, event.category]
    .filter(Boolean)
    .map(s => String(s).trim().toLowerCase())
    .join(' ');
  const isBoothType = /\bbooth(s)?\b/.test(boothTypeString);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // When details open, check registration to determine rating eligibility and current rating
  useEffect(() => {
    if (!open) return
    let cancelled = false
    const id = event?._id || event?.id
    if (!id) return
    ;(async () => {
      setRatingError('')
      setIsRegistered(false)
      setRegistration(null)
      setRating(0)
      try {
        const res = await checkRegistration(id)
        if (cancelled) return
        if (res && res.success) {
          setIsRegistered(!!res.isRegistered)
          setRegistration(res.registration || null)
          const current = res.registration?.rating ?? 0
          setRating(Number(current) || 0)
          // Eligibility: allow any registered user to rate after the event ends
          const reg = res.registration || null
          const eventEnd = event?.endDate || event?.endsAt || null
          const eventEnded = eventEnd ? (new Date() > new Date(eventEnd)) : false
          setIsEligibleToRate(!!(reg && eventEnded))
        }
      } catch (err) {
        if (!cancelled) setRatingError('Failed to verify registration')
      }
    })()
    return () => { cancelled = true }
  }, [open, event])

  const eventId = event?._id || event?.id
  async function handleRate(value) {
    setRatingError('')
    if (!eventId) { setRatingError('Missing event id'); return }
    if (!isRegistered) { setRatingError('You must be registered to rate this event'); return }
    if (!isEligibleToRate) { setRatingError('Rating available after the event ends for registered users'); return }
    setRatingLoading(true)
    try {
      const res = await rateEvent(eventId, { rating: value })
      if (res && res.success) {
        setRating(Number(res.rating) || value)
        // update registration locally
        setRegistration((prev) => ({ ...(prev || {}), rating: Number(res.rating) || value }))
      } else {
        setRatingError(res?.message || 'Failed to save rating')
      }
    } catch (err) {
      setRatingError(err?.message || 'Failed to save rating')
    } finally {
      setRatingLoading(false)
    }
  }

  // Handle comment submission
  async function handleCommentSubmit(e) {
    e?.stopPropagation()
    setCommentError('')
    setCommentSaved(false)
    if (!eventId) { setCommentError('Missing event id'); return }
    if (!isRegistered) { setCommentError('You must be registered to comment'); return }
    if (!commentText || !commentText.trim()) { setCommentError('Comment cannot be empty'); return }
    setCommentLoading(true)
    try {
      const res = await commentEvent(eventId, { comment: commentText.trim() })
      if (res && res.success) {
        setCommentSaved(true)
        // update local registration
        setRegistration((prev) => ({ ...(prev || {}), comment: res.comment || commentText.trim() }))
        setCommentText('')
      } else {
        setCommentError(res?.message || 'Failed to save comment')
      }
    } catch (err) {
      setCommentError(err?.message || 'Failed to save comment')
    } finally {
      setCommentLoading(false)
    }
  }

  const startVal = event.startDate || event.startsAt || null;
  let s = null;
  try { s = startVal ? new Date(startVal) : null; if (s && isNaN(s.getTime())) s = null } catch { s = null }
  const endVal = event.endDate || event.endsAt || null;
  let e = null;
  try { e = endVal ? new Date(endVal) : null; if (e && isNaN(e.getTime())) e = null } catch { e = null }

  const regDeadlineRaw = event.registrationDeadline || event.registerBy || event.deadline || null;
  const regDeadline = regDeadlineRaw ? new Date(regDeadlineRaw) : null;

  const eventHasPassed = () => {
    const now = new Date();
    if (endVal) {
      const endDate = new Date(endVal);
      return !isNaN(endDate.getTime()) && endDate < now;
    }
    if (startVal) {
      const startDate = new Date(startVal);
      return !isNaN(startDate.getTime()) && startDate < now;
    }
    return false;
  };

  const canArchive = (user?.role === 'EventOffice' || user?.role === 'Admin') && eventHasPassed() && !event.archived && !event.isArchived;

  const handleArchive = async () => {
    const id = event._id || event.id;
    if (!id) return;
    try {
      setArchiving(true);
      const resp = await archiveEvent(id);
      if (resp?.success) {
        if (onArchived) {
          onArchived(id);
        }
        setOpen(false);
      } else {
        alert(resp?.error || 'Failed to archive event');
      }
    } catch (err) {
      alert(err?.message || 'Failed to archive event');
    } finally {
      setArchiving(false);
    }
  };

  async function handleCancelRegistration(e) {
    e?.stopPropagation();
    if (!eventId) return;
    setCancelling(true);
    try {
      const res = await cancelRegistration(eventId);
      if (res && res.success) {
        setIsRegistered(false);
        setRegistration(null);
        setCancelModalOpen(false);
        setOpen(false);
        
        if (typeof onDelete === 'function') onDelete(event);
      } else {
        alert(res?.message || 'Failed to cancel registration');
      }
    } catch (err) {
      alert(err?.message || 'Failed to cancel registration');
    } finally {
      setCancelling(false);
    }
  }

  const openCancelModal = (e) => {
    e?.stopPropagation();
    setCancelModalOpen(true);
  };

  const MetaRow = ({ label, children }) => (
    <div>
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className="font-medium">{children}</div>
    </div>
  );

  const canGenerateExternalQR = () => {
    // Only EventOffice role can generate
    return String(user?.role || '').toLowerCase() === 'eventoffice';
  };

  const isBazaarOrConference = () => {
    const t = String(event.type || '').toLowerCase();
    const cat = String(event.category || '').toLowerCase();
    return ['bazaar','conference'].some(x => t === x || cat === x || t.includes(x) || cat.includes(x));
  };

  const handleGenerateExternalQR = async () => {
    setQrError('');
    try {
      if (!isBazaarOrConference()) {
        alert('External visitor QR codes are only available for Bazaars or Conferences.');
        return;
      }
      const evId = event._id || event.id;
      if (!evId) throw new Error('Missing event id');
      setGeneratingQR(true);
      // Token pattern understood by verification endpoint: EXTVISITOR|<eventId>|<timestamp>
      const token = btoa(`EXTVISITOR|${evId}|${Date.now()}`);
      const verifyUrl = `${window.location.origin}/verify-entry?token=${token}`;
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(verifyUrl)}`;
      const resp = await fetch(qrUrl);
      if (!resp.ok) throw new Error('Failed to fetch QR image');
      const blob = await resp.blob();
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeName = String(event.name || event.title || 'event').replace(/[^a-z0-9]+/gi,'-').toLowerCase();
      a.href = dlUrl;
      a.download = `external-visitor-${safeName}-qr.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(dlUrl);
    } catch (err) {
      console.error('QR generation failed', err);
      setQrError(err?.message || 'Failed to generate QR code');
      alert(err?.message || 'Failed to generate QR code');
    } finally {
      setGeneratingQR(false);
    }
  };

  return (
    <>
      {open && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />

          <div
            className="relative bg-white rounded-lg shadow-xl max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto z-10"
            onClick={(ev) => ev.stopPropagation()}
            style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
            data-force-light
          >
              <div className="relative w-full h-52 overflow-hidden rounded-t-lg">
              <img
                src={event?.heroImage?.url || (typeof event?.heroImage === 'string' ? event?.heroImage : null) || event?.imageUrl || event?.image || defaultImg}
                alt={event?.name || event?.title || 'event'}
                className="w-full h-full object-cover"
              />

              <div className="absolute top-3 right-3 flex items-center gap-2">
                <button
                  onClick={() => setOpen(false)}
                  className="bg-white/80 hover:bg-white px-2 py-1 rounded text-slate-700 flex items-center gap-1"
                  aria-label="Close details"
                  type="button"
                >
                  <XMarkIcon className="w-4 h-4" />
                </button>
              </div>
              {/* Removed overlay QR button; will render below image */}
            </div>
            {/* New QR button placement: directly below image */}
            {canGenerateExternalQR() && isBazaarOrConference() && (
              <div className="px-4 pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleGenerateExternalQR}
                  disabled={generatingQR}
                  className="group inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors"
                  title="Download QR code for external visitor verification"
                  aria-label="Generate external visitor QR code"
                >
                  <FaQrcode className="w-4 h-4" />
                  {generatingQR ? 'Generating QR…' : 'External Visitor QR'}
                </button>
              </div>
            )}

            <div className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{event.name || event.title || 'Untitled Event'}</h2>
                  {registration && registration.status && (
                    <div className="mt-1">
                      <span className="inline-block px-2 py-0.5 text-xs rounded bg-slate-100 text-slate-800">Registration: {String(registration.status)}</span>
                      {((event?.endDate || event?.endsAt) && (new Date() > new Date(event?.endDate || event?.endsAt))) ? (
                        <span className="ml-2 inline-block px-2 py-0.5 text-xs rounded bg-emerald-50 text-emerald-800">Event ended</span>
                      ) : null}
                    </div>
                  )}
                  <div className="mt-2 flex items-center gap-3">
                    {showRating && (
                    <div className="flex items-center gap-1" aria-hidden>
                      {[0,1,2,3,4].map((i) => {
                        const filled = i < (Number(rating) || 0)
                        const base = filled ? 'text-amber-400' : 'text-gray-300'
                        const disabled = !isEligibleToRate || ratingLoading
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={(e) => { e.stopPropagation(); if (!disabled) handleRate(i + 1) }}
                            disabled={disabled}
                            aria-label={`Rate ${i + 1} stars`}
                            className={`${base} text-2xl leading-none focus:outline-none`}
                          >
                            ★
                          </button>
                        )
                      })}
                    </div>
                    )}

                    {showRating && (
                    <div className="text-sm text-slate-600">
                      {(ratingLoading) ? <span className="text-sm text-slate-500">Saving...</span>
                        : (ratingError ? <span className="text-sm text-red-500">{ratingError}</span>
                          : (!isRegistered ? <span className="text-sm text-slate-500">Register to rate</span>
                            : (!isEligibleToRate ? <span className="text-sm text-slate-500">Rating available after the event ends</span>
                              : <span className="text-sm text-slate-600">Your rating: {rating || '—'}</span>)))}
                    </div>
                    )}
                    <div>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setOpenComments(true) }}
                        className="ml-3 px-3 py-1 rounded bg-slate-100 text-sm text-slate-800 dark:bg-slate-800 dark:text-slate-100 border border-transparent dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700"
                      >
                        View comments
                      </button>
                    </div>
                  </div>

                  {/* Comment box for attendees */}
                  {showRating && isRegistered && (
                    <div className="mt-3">
                      <label className="block text-sm text-slate-700 mb-1">Comment about this event</label>
                      <textarea
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        onClick={(ev) => ev.stopPropagation()}
                        onKeyDown={(ev) => ev.stopPropagation()}
                        rows={3}
                        className="w-full border rounded p-2 text-sm"
                        placeholder="Share your experience..."
                        style={{ backgroundColor: '#ffffff', color: '#0f172a', borderColor: '#e6edf3' }}
                      />
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          onClick={handleCommentSubmit}
                          disabled={commentLoading}
                          className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
                        >
                          {commentLoading ? 'Saving...' : 'Submit Comment'}
                        </button>
                        {commentError && <div className="text-sm text-red-500">{commentError}</div>}
                        {commentSaved && <div className="text-sm text-green-600">Saved</div>}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2">
                  {isRegistered && registration && registration.status && (
                    <button
                      onClick={openCancelModal}
                      disabled={cancelling}
                      className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded text-xs font-medium shadow-sm transition-colors"
                      title="Cancel Registration"
                    >
                      {cancelling ? 'Cancelling...' : 'Cancel Registration'}
                    </button>
                  )}

                  {showActions && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setOpenEdits(true); }}
                      className="flex items-center gap-2 bg-input-surface text-text-var px-3 py-1 rounded text-sm"
                    >
                      <DocumentTextIcon className="w-4 h-4" />
                      <span>View edits</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setOpenParticipants(true); }}
                      className="flex items-center gap-2 bg-input-surface text-text-var px-3 py-1 rounded text-sm"
                    >
                      <UsersIcon className="w-4 h-4 text-slate-700" />
                      <span>Participants</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); if (typeof event.onEdit === 'function') event.onEdit(event); else if (typeof onEdit === 'function') onEdit(event); else console.info('Edit handler not provided for event', event._id || event.id); }}
                      className="flex items-center gap-2 bg-input-surface text-text-var px-3 py-1 rounded text-sm"
                    >
                      <PencilSquareIcon className="w-4 h-4 text-slate-700" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); if (typeof event.onDelete === 'function') event.onDelete(event); if (typeof onDelete === 'function') onDelete(event); }}
                      className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-red-400 px-3 py-1 rounded text-sm"
                    >
                      <TrashIcon className="w-4 h-4" />
                      <span>Delete</span>
                    </button>
                  </div>
                )}

                  {isEventOffice && (
                  <div className="flex items-center gap-2">
                    {/* Archive Button */}
                    {canArchive && (
                      <button
                        onClick={handleArchive}
                        disabled={archiving}
                        className="flex items-center gap-2 px-3 py-1 rounded text-sm bg-orange-50 hover:bg-orange-100 text-orange-600"
                        aria-label="Archive event"
                        type="button"
                      >
                        <ArchiveBoxIcon className="w-4 h-4" />
                        <span>{archiving ? 'Archiving...' : 'Archive'}</span>
                      </button>
                    )}

                    {/* Restrict Button */}
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setRestrictError('');
                          setRestrictDraft(Array.isArray(restricted) ? restricted.slice() : []);
                          setRestrictOpen(!restrictOpen);
                        }}
                        className="flex items-center gap-2 px-3 py-1 rounded text-sm bg-slate-100 hover:bg-slate-200 text-slate-700"
                      >
                        <LockClosedIcon className="w-4 h-4" />
                        <span>Restrict</span>
                      </button>
                      {restrictOpen && (
                        <div className="absolute top-full right-0 mt-2 z-20 bg-white border border-slate-200 rounded shadow-md p-3 w-56" onClick={(e) => e.stopPropagation()}>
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
                    </div>

                    {/* View Participants Button (Professor Only) */}
                    {showActions && isWorkshop && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenParticipants(true);
                        }}
                        className="flex items-center gap-2 px-3 py-1 rounded text-sm bg-purple-50 hover:bg-purple-100 text-purple-600"
                      >
                        <UsersIcon className="w-4 h-4" />
                        <span>Participants</span>
                      </button>
                    )}

                    {/* Edit Button */}
                    {!isBoothType && !isWorkshop && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const id = event._id || event.id;
                          const t = String(event.type || '').trim().toLowerCase();
                          if (!id) return;
                          if (t.includes('bazaar')) navigate(`/eventsoffice/createbazaar?edit=${id}`);
                          else if (t.includes('trip')) navigate(`/eventsoffice/createtrip?edit=${id}`);
                          else if (t.includes('conference')) navigate(`/eventsoffice/createconference?edit=${id}`);
                          else if (t.includes('gym')) navigate(`/eventsoffice/creategym?edit=${id}`);
                          else if (t.includes('workshop')) navigate(`/eventsoffice/createworkshop?edit=${id}`);
                          else navigate(`/eventsoffice`);
                        }}
                        className="flex items-center gap-2 px-3 py-1 rounded text-sm bg-slate-100 hover:bg-slate-200 text-slate-700"
                      >
                        <PencilSquareIcon className="w-4 h-4" />
                        <span>Edit</span>
                      </button>
                    )}

                    {/* Delete Button */}
                    <button
                      onClick={async (e) => {
                        e.stopPropagation();
                        const id = event._id || event.id;
                        if (!id) return;
                        const sure = window.confirm('Delete this event? This cannot be undone.');
                        if (!sure) return;
                        try {
                          const resp = await deleteEvent(id);
                          if (resp?.success) {
                            if (onDelete) onDelete(id);
                            else if (onArchived) onArchived(id);
                            setOpen(false);
                          } else {
                            alert(resp?.error || 'Failed to delete');
                          }
                        } catch (err) {
                          alert(err?.message || 'Failed to delete');
                        }
                      }}
                      className="flex items-center gap-2 px-3 py-1 rounded text-sm bg-red-50 hover:bg-red-100 text-red-500"
                    >
                      <TrashIcon className="w-4 h-4" />
                      <span>Delete</span>
                    </button>
                  </div>
                )}
                </div>
              </div>
              {qrError && <div className="mt-2 text-[11px] text-red-600">{qrError}</div>}

              {(event.description) && (
                <div className="mt-3 text-sm text-slate-700 bg-slate-50 p-3 rounded">
                  {event.description}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-sm text-slate-700 mt-4">
                {event.type && <MetaRow label="Type">{event.type}</MetaRow>}
                {event.location && <MetaRow label="Location">{event.location}</MetaRow>}
                {s && <MetaRow label="Start">{s.toLocaleString()}</MetaRow>}
                {e && !isNaN(e.getTime()) && <MetaRow label="End">{e.toLocaleString()}</MetaRow>}
                {regDeadline && !isNaN(regDeadline.getTime()) && <MetaRow label="Registration deadline">{regDeadline.toLocaleString()}</MetaRow>}
                {(typeof event.price !== 'undefined' && event.price !== null) && <MetaRow label="Price">{Number(event.price) === 0 ? 'Free' : `${Number(event.price).toLocaleString()} EGP`}</MetaRow>}
                {typeof event.capacity !== 'undefined' && <MetaRow label="Capacity">{String(event.capacity)}</MetaRow>}
                {typeof event.budget !== 'undefined' && event.budget !== null && <MetaRow label="Budget">{Number(event.budget).toLocaleString()}</MetaRow>}
                {event.fundingSource && <MetaRow label="Funding source">{String(event.fundingSource)}</MetaRow>}
                {event.professorName && <MetaRow label="Professor">{event.professorName}</MetaRow>}
                {event.faculty && <MetaRow label="Faculty">{event.faculty}</MetaRow>}
              </div>

              {Array.isArray(event.vendors) && event.vendors.length > 0 && (
                <div className="mt-4">
                  <div className="text-sm text-slate-500 mb-2">Vendors ({event.vendors.length})</div>
                  <div className="flex flex-wrap gap-3">
                    {event.vendors.map((v, idx) => {
                      // Handle both string vendor names and vendor objects
                      const isObject = typeof v === 'object' && v !== null
                      const vendorName = isObject ? (v.name || v.CompanyName || v.email || 'Vendor') : v
                      const vendorLogo = isObject ? v.logo : null
                      
                      return (
                        <div key={v._id || v.id || v.email || idx} className="flex flex-col items-center gap-1">
                          {vendorLogo ? (
                            <img 
                              src={vendorLogo} 
                              alt={vendorName} 
                              className="w-12 h-12 rounded-full object-cover border-2 border-slate-200"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center border-2 border-slate-300">
                              <span className="text-slate-600 font-semibold text-sm">
                                {vendorName?.charAt(0)?.toUpperCase() || 'V'}
                              </span>
                            </div>
                          )}
                          <span className="text-xs text-slate-800 text-center max-w-[80px] truncate" title={vendorName}>
                            {vendorName}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Event Group Chat */}
              <div className="mt-6 pt-4 border-t border-slate-200">
                <EventChatFeature 
                  eventId={event._id || event.id} 
                  eventName={event.name || event.title || 'Event Chat'}
                />
              </div>

            </div>
          </div>
        </div>,
        document.body
      )}
      {showActions && <EditRequestsSlideOver open={openEdits} onClose={() => setOpenEdits(false)} eventId={event._id || event.id} event={event} />}
      {showActions && <ParticipantsSlideOver open={openParticipants} onClose={() => setOpenParticipants(false)} eventId={event._id || event.id} event={event} />}
      <CommentsModal open={openComments} onClose={() => setOpenComments(false)} eventId={event._id || event.id} />
      
      {/* Cancel Registration Confirmation Modal */}
      {cancelModalOpen && createPortal(
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setCancelModalOpen(false)} />
          <div 
            className="relative bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6 z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Cancel Registration</h3>
            <p className="text-sm text-slate-600 mb-6">
              Are you sure you want to cancel your registration for <span className="font-medium">{event.name || event.title || 'this event'}</span>? 
              Any applicable refunds will be credited to your wallet.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Keep Registration
              </button>
              <button
                type="button"
                onClick={handleCancelRegistration}
                disabled={cancelling}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg transition-colors"
              >
                {cancelling ? 'Cancelling...' : 'Yes, Cancel Registration'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default DetailsButton;
