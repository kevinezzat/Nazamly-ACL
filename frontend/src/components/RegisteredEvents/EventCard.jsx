import React, { useState, useEffect } from "react";
import useAuth from "../../hooks/useAuth";
import { TrashIcon, PencilSquareIcon } from '@heroicons/react/20/solid'
import defaultImg from "../../assets/landing.png";
import { FaHeart, FaRegHeart } from 'react-icons/fa'
import { addFavorite, removeFavorite } from '../../services/favoritesService'
import DetailsButton from './DetailsButton'

const EventCard = ({ event = {}, imageUrl, date, title, subtitle, description, onClick, actions = [], showFavorite = true, showDetails = true, showRating = false, onDelete }) => {
  const { user } = useAuth();
  const [hovered, setHovered] = useState(false)
  const [isFavorite, setIsFavorite] = useState(!!(event && (event.isFavorite || event.__favorite)))
  const [favoriteObj, setFavoriteObj] = useState(event && event.__favorite ? event.__favorite : null)
  const [processingFav, setProcessingFav] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)

  const handleCardClick = (e) => {
    if (onClick) {
      onClick(e)
    } else if (showDetails) {
      setDetailsOpen(true)
    }
  }

  useEffect(() => {
    let mounted = true
    const initFav = async () => {
      const evId = event.id || event._id || (event.__favorite && event.__favorite.event?._id) || null
      if (!evId) return

      // Prefer explicit flag if provided by API
      if (typeof event.isFavorite !== 'undefined') {
        setIsFavorite(!!event.isFavorite)
        if (event.__favorite) setFavoriteObj(event.__favorite)
        return
      }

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

  const startVal = event.startDate || event.startsAt || date;
  let d = null
  try {
    d = startVal ? new Date(startVal) : null
    if (d && isNaN(d.getTime())) d = null
  } catch {
    d = null
  }
  const month = d ? d.toLocaleString("en-US", { month: "short" }).toUpperCase() : "TBD";
  const day = d ? String(d.getDate()) : "";
  const endVal = event.endDate || event.endsAt;
  const de = endVal ? new Date(endVal) : null;

  // Additional details: registration deadline, budget, professor info
  const regDeadlineRaw = event.registrationDeadline || event.registerBy || event.deadline || null;
  const regDeadline = regDeadlineRaw ? new Date(regDeadlineRaw) : null;
  const budget = typeof event.budget !== 'undefined' ? event.budget : undefined;
  const fundingSource = event.fundingSource || event.funding || null;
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

  const baseStyle = {
    boxSizing: 'border-box',
    width: 285,
    height: 288,
    borderRadius: 4,
    border: `1px solid #e2e8f0`, // Fixed light border
    filter: 'none'
  }

  // hoverStyle is applied inline directly where needed

  return (
    // Fixed width like in the spec
    <article
      style={{ boxSizing: 'border-box', width: 285 }}
      className={`${(onClick || showDetails) ? 'cursor-pointer' : ''}`}
      onClick={handleCardClick}
      {...((onClick || showDetails) ? { role: 'button', tabIndex: 0, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCardClick(e); } } } : {})}
    >
      <div
        className={
          `group relative flex flex-col overflow-hidden
          transition-all duration-200 ease-out`
        }
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{ 
          ...baseStyle,
          backgroundColor: '#ffffff',
          borderColor: '#e2e8f0',
          ...(hovered ? { border: '2px solid #4F4CEE', filter: 'drop-shadow(6px 8px 0px #0022BA)' } : {}) 
        }}
      >
        {/* Top image — exact ratio */}
        <div className="relative w-full h-[160px] overflow-hidden">
          <img
            src={event?.heroImage?.url || (typeof event?.heroImage === 'string' ? event?.heroImage : null) || event?.imageUrl || event?.image || imageUrl || defaultImg}
            alt={event?.name || event?.title || title || "event"}
            className="w-full h-full object-cover"
          />
          {/* Top-right: Favorite toggle; Top-left: Details toggle */}
          <div className="absolute inset-0 flex items-start justify-between p-2 opacity-0 group-hover:opacity-100 transition-opacity space-x-2">
            <div className="flex items-start">
              <div className="flex items-center gap-2">
              {actions && actions.map((a, idx) => (
                <button
                  key={a.key || `action-${idx}`}
                  onClick={(e) => { e.stopPropagation(); if (!a.disabled && typeof a.onClick === 'function') a.onClick(e); }}
                  className={`${a.className || 'bg-white/10 hover:bg-white/20 text-white px-2 py-1 rounded text-xs'}`} 
                  title={a.title || a.label}
                  disabled={a.disabled}
                >
                  {/* Support passing an icon spec or a React node as label */}
                  {a.icon === 'trash' ? <TrashIcon className="w-4 h-4" /> : (a.icon === 'edit' ? <PencilSquareIcon className="w-4 h-4" /> : (a.label || null))}
                </button>
              ))}
            </div>
            </div>
            <div className="flex items-start gap-2">
            <div>
              {showDetails && (
              <div onClick={(e) => e.stopPropagation()}>
                <DetailsButton event={event} showRating={showRating} isOpen={detailsOpen} onClose={() => setDetailsOpen(false)} onDelete={onDelete} />
              </div>
              )}
            </div>
            <div className="flex items-start">
              {showFavorite && (
              <button
                onClick={async (e) => {
                  e.stopPropagation();
                  if (processingFav) return;
                  setProcessingFav(true);
                  try {
                    const evId = event.id || event._id || (event.__favorite && event.__favorite.event?._id) || null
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
          {/* Restriction badge: show under the status badge (left) so it doesn't overlap hover icons */}
          {(() => {
            const roles = Array.isArray(event.restrictedTo) ? event.restrictedTo : [];
            if (roles.length === 0) return null;
            const role = String(user?.role || '').toLowerCase();
            const allowed = roles.map(r => String(r || '').toLowerCase());
            // Show badge only if current user's role is NOT allowed
            if (!allowed.includes(role)) {
              return (
                <span
                  title={`Restricted to: ${roles.join(', ')}`}
                  className="absolute top-12 left-3 text-xs px-2 py-1 rounded bg-amber-600 text-white"
                >
                  Restricted
                </span>
              );
            }
            return null;
          })()}
        </div>

        {/* Bottom content */}
        <div className="flex flex-1">
          <div className="w-[52px] flex flex-col items-center justify-center border-r border-slate-200 bg-white">
            <div className="text-[10px] font-medium tracking-widest text-slate-500">
              {month || "--"}
            </div>
            <div className="text-lg leading-none font-bold mt-1 text-slate-900">
              {day || "–"}
            </div>
          </div>

          <div className="flex-1 p-3 flex flex-col min-w-0">
            <h3 className="text-sm font-semibold leading-snug line-clamp-2 card-title text-slate-900">
              {event.name || event.title || title || "Untitled Event"}
            </h3>

            <div className="text-xs mt-1 truncate text-slate-500">
              {(event.type || "") || (subtitle ? subtitle.split(" ")[0] : "Event")}{event.location ? ` • ${event.location}` : ""}
            </div>

            {(event.startsAt || event.startDate) && (() => {
              try{
                const s = new Date(event.startsAt || event.startDate)
                const e = (event.endsAt || event.endDate) ? new Date(event.endsAt || event.endDate) : null
                if (isNaN(s.getTime())) return null
                return (
                  <div className="text-xs mt-1 text-slate-500">
                    {s.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {e && !isNaN(e.getTime()) ? ` – ${e.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                  </div>
                )
              } catch { return null }
            })()}

            {(professorDisplay || regDeadline) && (
              <div className="mt-1 text-[11px] space-y-0.5 text-slate-500">
                {professorDisplay && (
                  <div className="truncate"><span className="text-slate-500 opacity-80">Professor:</span> {professorDisplay}</div>
                )}
                {regDeadline && !isNaN(regDeadline.getTime()) && (
                  <div className="truncate"><span className="text-slate-500 opacity-80">Register by:</span> {regDeadline.toLocaleString()}</div>
                )}
              </div>
            )}

            {(event.description || description) && (
              <p className="mt-auto text-xs line-clamp-2 text-slate-500">
                {event.description || description}
              </p>
            )}
          </div>
        </div>
        {/* Details are now shown in a modal via DetailsButton; inline expandable panel removed */}
      </div>
    </article>
  );
};

export default EventCard;