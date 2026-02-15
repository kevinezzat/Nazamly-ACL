import React from 'react'
import defaultImg from '../../assets/landing.png'
import { applyToBazaar } from '../../services/vendorService'
import DetailsButton from '../RegisteredEvents/DetailsButton'

const MAX_ATTENDEES = 5

const VendorEventCard = ({ event = {}, imageUrl, hasApplied = false, onApplied }) => {
  const [hovered, setHovered] = React.useState(false)
  const [detailsOpen, setDetailsOpen] = React.useState(false)
  const [openModal, setOpenModal] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState('')
  const [success, setSuccess] = React.useState('')
  const [boothSize, setBoothSize] = React.useState('2x2')
  const [attendees, setAttendees] = React.useState([{ name: '', email: '', idFile: null, idFileName: '' }])

  const startVal = event.startDate || event.startsAt
  let d = null
  try { d = startVal ? new Date(startVal) : null; if (d && isNaN(d.getTime())) d = null } catch { d = null }
  const month = d ? d.toLocaleString('en-US', { month: 'short' }).toUpperCase() : 'TBD'
  const day = d ? String(d.getDate()) : ''

  const onAddAttendee = () => {
    if (attendees.length < MAX_ATTENDEES) setAttendees([...attendees, { name: '', email: '', idFile: null, idFileName: '' }])
  }
  const onRemoveAttendee = (idx) => {
    setAttendees(attendees.filter((_, i) => i !== idx))
  }
  const onChangeAttendee = (idx, field, value) => {
    const copy = attendees.slice()
    copy[idx] = { ...copy[idx], [field]: value }
    setAttendees(copy)
  }

  const handleIdUpload = (idx, file) => {
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        setError('ID file must be JPG, PNG, or PDF format');
        return;
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        setError('ID file must be smaller than 5MB');
        return;
      }
      // Update both fields in a single state update to avoid race condition
      const copy = attendees.slice()
      copy[idx] = { ...copy[idx], idFile: file, idFileName: file.name }
      setAttendees(copy)
      setError(''); // Clear any previous errors
    }
  }

  const handleIdRemove = (idx) => {
    // Update both fields in a single state update to avoid race condition
    const copy = attendees.slice()
    copy[idx] = { ...copy[idx], idFile: null, idFileName: '' }
    setAttendees(copy)
  }

  const onSubmit = async (e) => {
    e?.preventDefault?.()
    setSubmitting(true)
    setError('')
    setSuccess('')
    try {
      // Prepare attendees data with ID files
      const validAttendees = attendees
        .filter(a => a.name?.trim() && a.email?.trim())
        .slice(0, MAX_ATTENDEES);
      
      if (validAttendees.length === 0) {
        setError('At least one complete attendee (with name, email, and ID) is required');
        setSubmitting(false);
        return;
      }

      // Check if any attendee has ID files
      const hasIdFiles = validAttendees.some(a => a.idFile)

      let resp
      if (hasIdFiles) {
        // Create FormData for file uploads
        const formData = new FormData()
        
        // Add attendees data as JSON string
        const attendeesData = validAttendees.map(a => ({
          name: a.name.trim(),
          email: a.email.trim()
        }))
        formData.append('attendees', JSON.stringify(attendeesData))
        
        // Add ID files
        validAttendees.forEach((attendee) => {
          if (attendee.idFile) {
            formData.append('attendeeIds', attendee.idFile)
          }
        })
        
        // Add other fields
        formData.append('boothSize', boothSize?.trim() || '2x2')
        
        resp = await applyToBazaar(event._id || event.id, formData)
      } else {
        // Regular JSON submission (no files)
        const attendeesData = validAttendees.map(a => ({
          name: a.name.trim(),
          email: a.email.trim()
        }))
        
        resp = await applyToBazaar(event._id || event.id, { 
          attendees: attendeesData, 
          boothSize: boothSize?.trim() || undefined 
        })
      }

      if (resp.success) {
        setSuccess('Application submitted successfully')
        try { onApplied?.(event._id || event.id) } catch { /* no-op */ }
        setTimeout(() => { setOpenModal(false); setSuccess('') }, 1500)
        // reset
        setBoothSize('')
        setAttendees([{ name: '', email: '', idFile: null, idFileName: '' }])
      } else {
        setError(resp.error || 'Failed to submit application')
      }
    } catch {
      setError('Failed to submit application')
    } finally {
      setSubmitting(false)
    }
  }

  const baseStyle = {
    boxSizing: 'border-box',
    width: 285,
    minHeight: 288,
    height: 'auto',
    borderRadius: 4,
    border: '1px solid #8B5CF6', // Thin brand purple border
    filter: 'none'
  }

  return (
    <article style={{ boxSizing: 'border-box', width: 285 }}>
      <div
        className={`group relative flex flex-col overflow-hidden bg-white transition-all duration-200 ease-out cursor-pointer`}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={() => setDetailsOpen(true)}
        style={{ ...baseStyle, ...(hovered ? { border: '2px solid #4F4CEE', filter: 'drop-shadow(6px 8px 0px #0022BA)' } : {}) }}
      >
        {/* Image */}
        <div className="relative w-full h-[160px] overflow-hidden">
          <img
            src={event?.heroImage?.url || event?.heroImage || event?.imageUrl || event?.image || imageUrl || defaultImg}
            alt={event?.name || 'bazaar'}
            className="w-full h-full object-cover"
          />

          {/* Hover actions: Apply */}
          <div className="absolute inset-0 flex items-start justify-end p-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="flex gap-2 items-center">
              <DetailsButton event={event} isOpen={detailsOpen} onClose={() => setDetailsOpen(false)} />

            </div>
          </div>
        </div>

        {/* Bottom content */}
        <div className="flex flex-1">
          <div className="w-[52px] flex flex-col items-center justify-center border-r bg-slate-50 border-slate-100">
            <div className="text-[10px] font-medium font-brand tracking-widest text-slate-500">{month || '--'}</div>
            <div className="text-lg leading-none font-bold font-brand mt-1 text-slate-900">{day || '–'}</div>
          </div>

          <div className="flex-1 p-3 flex flex-col min-w-0">
            <h3 className="text-sm font-semibold leading-snug line-clamp-2 font-brand card-title text-slate-900">{event.name || 'Bazaar'}</h3>
            <div className="text-xs text-slate-500 mt-1 truncate">Bazaar{event.location ? ` • ${event.location}` : ''}</div>
            {event.startDate && (() => {
              try{
                const s = new Date(event.startDate)
                const e = event.endDate ? new Date(event.endDate) : null
                if (isNaN(s.getTime())) return null
                return (
                  <div className="text-xs mt-1 text-slate-500">
                    {s.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {e && !isNaN(e.getTime()) ? ` – ${e.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                  </div>
                )
              } catch { return null }
            })()}
            {event.description && (
              <p className="mt-auto text-xs line-clamp-2 text-slate-500">{event.description}</p>
            )}
          </div>
        </div>

        {/* Details are now shown in a modal via DetailsButton; inline expandable panel removed */}
        
        {/* Slide-out Action Section */}
        <div className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] transition-[grid-template-rows] duration-300 ease-out">
          <div className="overflow-hidden">
            <div className="p-3 pt-0">
              <button
                onClick={(e) => { e.stopPropagation(); if (!hasApplied) setOpenModal(true) }}
                className={`w-full py-2 rounded text-sm font-medium text-white transition-colors ${hasApplied ? 'bg-slate-400 cursor-not-allowed' : 'bg-[#8B5CF6] hover:bg-[#7c4dff]'}`}
                aria-label={hasApplied ? 'Already applied' : 'Apply to bazaar'}
                disabled={hasApplied}
              >
                {hasApplied ? 'Applied' : 'Apply'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      {openModal && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60" onClick={() => setOpenModal(false)}>
          <div className="w-full max-w-lg bg-white rounded-xl p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-semibold mb-4 font-brand text-slate-900">Apply to {event.name || 'Bazaar'}</h2>
            {error && <div className="mb-3 text-sm text-red-600">{error}</div>}
            {success && <div className="mb-3 text-sm text-green-600">{success}</div>}

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="block text-sm mb-1 font-brand text-slate-700">Booth size</label>
                <select
                  value={boothSize}
                  onChange={(e) => setBoothSize(e.target.value)}
                  className="w-full px-3 py-2 rounded focus:outline-none border border-slate-300 bg-white text-slate-900"
                >
                  <option value="2x2">2x2</option>
                  <option value="4x4">4x4</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-brand text-slate-700">Attendees (max {MAX_ATTENDEES})</label>
                  {attendees.length < MAX_ATTENDEES && (
                    <button type="button" onClick={onAddAttendee} className="text-xs text-indigo-600 hover:underline font-brand">Add attendee</button>
                  )}
                </div>
                <div className="text-xs text-slate-500 mb-2">
                  At least one complete attendee required (name and email)
                </div>

                <div className="space-y-3 max-h-60 overflow-auto pr-1">
                  {attendees.map((a, idx) => (
                    <div key={idx} className="p-3 rounded-lg space-y-2 bg-slate-50 border border-slate-200">
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-center">
                        <input
                          type="text"
                          value={a.name}
                          onChange={(e) => onChangeAttendee(idx, 'name', e.target.value)}
                          placeholder="Full Name"
                          className="md:col-span-2 px-3 py-2 rounded focus:outline-none border border-slate-300 bg-white text-slate-900 placeholder-slate-400"
                        />
                        <input
                          type="email"
                          value={a.email}
                          onChange={(e) => onChangeAttendee(idx, 'email', e.target.value)}
                          placeholder="Email Address"
                          className="md:col-span-2 px-3 py-2 rounded focus:outline-none border border-slate-300 bg-white text-slate-900 placeholder-slate-400"
                        />
                        {attendees.length > 1 && (
                          <button type="button" onClick={() => onRemoveAttendee(idx)} className="text-xs text-red-600 hover:underline px-2">✕</button>
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-600">
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.pdf"
                              onChange={(e) => handleIdUpload(idx, e.target.files[0])}
                              className="hidden"
                            />
                            <span className="px-2 py-1 bg-indigo-50 border border-indigo-200 rounded text-xs text-indigo-600 hover:bg-indigo-100 transition-colors">
                              Upload ID
                            </span>
                          </label>
                          {a.idFileName && (
                            <>
                              <span className="text-xs text-green-600 flex items-center gap-1">
                                ✓ {a.idFileName}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleIdRemove(idx)}
                                className="px-2 py-1 bg-red-50 border border-red-200 rounded text-xs text-red-600 hover:bg-red-100 transition-colors"
                              >
                                Remove
                              </button>
                            </>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          Optional: Government-issued ID (JPG, PNG, PDF • Max 5MB)
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpenModal(false)} className="px-4 py-2 rounded text-sm font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 rounded text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-80 transition-colors">
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </article>
  )
}

export default VendorEventCard
