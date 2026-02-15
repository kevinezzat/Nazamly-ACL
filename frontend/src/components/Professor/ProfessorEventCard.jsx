import React from "react";
import DetailsButton from '../RegisteredEvents/DetailsButton';
import landing from "../../assets/landing.png";

// Professor-specific EventCard: supports onEdit and onDelete actions
const ProfessorEventCard = ({ event = {}, imageUrl, date, title, subtitle, description, onClick, onEdit, onDelete }) => {
  const [open, setOpen] = React.useState(false)
  const [detailsOpen, setDetailsOpen] = React.useState(false)
  const startVal = event.startDate || event.startsAt || date;
  const [hovered, setHovered] = React.useState(false)
  const rootRef = React.useRef(null)
  
  const handleCardClick = (e) => {
    if (onClick) {
      onClick(e)
    } else {
      setDetailsOpen(true)
    }
  }
  
  

  React.useEffect(() => {
    const onDocClick = (e) => {
      if (!rootRef.current) return
      if (open && !rootRef.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('click', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('click', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  let d = null
  try {
    d = startVal ? new Date(startVal) : null
    if (d && isNaN(d.getTime())) d = null
  } catch {
    d = null
  }
  const month = d ? d.toLocaleString("en-US", { month: "short" }).toUpperCase() : "TBD";
  const day = d ? String(d.getDate()) : "";

  const baseStyle = {
    boxSizing: 'border-box',
    width: 285,
    height: 288,
    borderRadius: 4,
    border: '1px solid #8B5CF6', // Thin brand purple border
    filter: 'none'
  }

  return (
    <article
      ref={rootRef}
      style={{ boxSizing: 'border-box', width: 285 }}
      className="cursor-pointer"
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCardClick(e); } }}
    >
      <div
        className={
          `group relative flex flex-col overflow-hidden bg-white
          transition-all duration-200 ease-out`
        }
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{ ...baseStyle, ...(hovered ? { border: '2px solid #4F4CEE', filter: 'drop-shadow(6px 8px 0px #0022BA)' } : {}) }}
      >
        <div className="relative w-full h-[160px] overflow-hidden">
          <img
            src={event?.heroImage?.url || (typeof event?.heroImage === 'string' ? event?.heroImage : null) || event?.imageUrl || event?.image || imageUrl || landing}
            alt={event?.name || event?.title || title || "event"}
            className="w-full h-full object-cover"
          />

          { (event.startsAt || event.startDate) && new Date(event.startsAt || event.startDate) > new Date() ? (
            <span className="absolute top-3 left-3 bg-purple-600 text-xs px-2 py-1 rounded text-white">UPCOMING</span>
          ) : (
            <span className="absolute top-3 left-3 bg-gray-700 text-xs px-2 py-1 rounded text-white">PAST</span>
          )}

          <div className="absolute inset-0 flex items-start justify-end p-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="absolute top-3 right-3">
              <div className="flex items-center gap-1 bg-black/25 rounded-md p-1">
                <div onClick={(e) => e.stopPropagation()}>
                  <DetailsButton event={event} onEdit={onEdit} onDelete={onDelete} isOpen={detailsOpen} onClose={() => setDetailsOpen(false)} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-1">
          <div className="w-[52px] flex flex-col items-center justify-center border-r border-slate-200 bg-white">
            <div className="text-[10px] font-medium tracking-widest text-slate-600">
              {month || "--"}
            </div>
            <div className="text-lg leading-none font-bold text-slate-900 mt-1">
              {day || "–"}
            </div>
          </div>

          <div className="flex-1 p-3 flex flex-col min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2 flex-1">
                {event.name || event.title || title || "Untitled Event"}
              </h3>
              {event.status && (
                <span className={`px-2 py-1 text-xs font-medium rounded-full whitespace-nowrap ${
                  event.status === 'Published' ? 'bg-green-100 text-green-700' :
                  event.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' :
                  event.status === 'Rejected' ? 'bg-red-100 text-red-700' :
                  event.status === 'Cancelled' ? 'bg-gray-100 text-gray-700' :
                  'bg-blue-100 text-blue-700'
                }`}>
                  {event.status}
                </span>
              )}
            </div>

            <div className="text-xs text-slate-600 mt-1 truncate">
              {(event.type || "") || (subtitle ? subtitle.split(" ")[0] : "Event")}{event.location ? ` • ${event.location}` : ""}
            </div>

            {(event.startsAt || event.startDate) && (() => {
              try{
                const s = new Date(event.startsAt || event.startDate)
                const e = (event.endsAt || event.endDate) ? new Date(event.endsAt || event.endDate) : null
                if (isNaN(s.getTime())) return null
                return (
                  <div className="text-xs text-slate-500 mt-1">
                    {s.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {e && !isNaN(e.getTime()) ? ` – ${e.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                  </div>
                )
              } catch { return null }
            })()}

            {(event.description || description) && (
              <p className="mt-auto text-xs text-slate-600 line-clamp-2">
                {event.description || description}
              </p>
            )}
          </div>
        </div>
        {/* Details are now displayed in a modal via DetailsButton; inline expandable panel removed */}
      </div>

      
    </article>
  );
};

export default ProfessorEventCard;