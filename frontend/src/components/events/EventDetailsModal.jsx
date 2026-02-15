import React from 'react'
import { FaHeart, FaRegHeart, FaQrcode, FaUsers, FaClock } from 'react-icons/fa'
import favoritesService from '../../services/favoritesService'
import { createRegistration, checkRegistration } from '../../services/registrationsService'
import { joinWaitlist, leaveWaitlist, checkWaitlistStatus } from '../../services/waitlistService'
import { archiveEvent } from '../../services/eventsService'
import useAuth from '../../hooks/useAuth'
import { ArchiveBoxIcon } from '@heroicons/react/20/solid'

// Controlled modal showing full event details and a simple inline register form.
export default function EventDetailsModal({ open, event = {}, onClose, onRegistered, onFavoriteChange, onDelete, onArchived }) {
  const { user } = useAuth()
  const [isFavorite, setIsFavorite] = React.useState(!!(event && (event.isFavorite || event.__favorite)))
  const [_favoriteObj, setFavoriteObj] = React.useState(event && event.__favorite ? event.__favorite : null)
  const [processingFav, setProcessingFav] = React.useState(false)

  const [registering, setRegistering] = React.useState(false)
  const [archiving, setArchiving] = React.useState(false)
  const [form, setForm] = React.useState({ name: '', email: '' })
  
  // Waitlist state
  const [isOnWaitlist, setIsOnWaitlist] = React.useState(false)
  const [waitlistPosition, setWaitlistPosition] = React.useState(null)
  const [joiningWaitlist, setJoiningWaitlist] = React.useState(false)
  const [leavingWaitlist, setLeavingWaitlist] = React.useState(false)
  
  // Registration status state
  const [isRegistered, setIsRegistered] = React.useState(false)
  const [checkingStatus, setCheckingStatus] = React.useState(false)
  
  // Get registered count from event data
  const registeredCount = event?.registrationCount || 0
  
  React.useEffect(() => {
    if (!open) return
    setForm({
      name: user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : user?.name || '',
      email: user?.email || ''
    })
    
    // Check registration and waitlist status when modal opens
    const checkStatuses = async () => {
      const evId = event?._id || event?.id
      if (!evId || !user) return
      
      setCheckingStatus(true)
      try {
        // Check registration status
        const regStatus = await checkRegistration(evId)
        if (regStatus?.success) {
          setIsRegistered(!!regStatus.isRegistered)
        }
        
        // Check waitlist status
        const waitStatus = await checkWaitlistStatus(evId)
        if (waitStatus?.success) {
          setIsOnWaitlist(!!waitStatus.isOnWaitlist)
          if (waitStatus.waitlistStatus) {
            setWaitlistPosition(waitStatus.waitlistStatus.position)
          }
        }
      } catch (err) {
        console.error('Error checking status:', err)
      } finally {
        setCheckingStatus(false)
      }
    }
    
    checkStatuses()
  }, [open, user, event])
  
  React.useEffect(() => {
    if (!open) return
    setForm({
      name: user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : user?.name || '',
      email: user?.email || ''
    })
  }, [open, user])

  React.useEffect(() => {
    let mounted = true
    const init = async () => {
      const evId = event?._id || event?.id || null
      if (!evId) return

      // If server provided an explicit flag, use it
      if (typeof event.isFavorite !== 'undefined') {
        if (!mounted) return
        setIsFavorite(!!event.isFavorite)
        if (event.__favorite) setFavoriteObj(event.__favorite)
        return
      }

      if (event && event.__favorite) {
        if (!mounted) return
        setIsFavorite(true)
        setFavoriteObj(event.__favorite)
        return
      }

      // No runtime check: prefer server-provided `isFavorite` or embedded `__favorite`.
      // If neither is present, default remains false (no network call).
    }
    init()
    return () => { mounted = false }
  }, [event])

  React.useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose && onClose() }
    if (open) document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const img = event.image || event.cover || event.imageUrl || ''
  const title = event.name || event.title || 'Untitled Event'
  const location = event.location || event.venue || ''
  const type = event.type || event.category || 'Event'
  const description = event.description || ''
  const dateSource = event.startDate || event.startsAt || event.date || event.start_time || null
  const d = dateSource ? new Date(dateSource) : null
  const endDateSource = event.endDate || event.endsAt || event.end_time || null
  const e = endDateSource ? new Date(endDateSource) : null

  const toggleFavorite = async () => {
    if (processingFav) return
    setProcessingFav(true)
    try {
      const evId = event._id || event.id || null
      if (!evId) throw new Error('Missing event id')
      if (isFavorite) {
        const res = await favoritesService.removeFavorite(evId)
        if (res?.success) {
          setIsFavorite(false)
          setFavoriteObj(null)
          onFavoriteChange && onFavoriteChange(evId, false, null)
        }
      } else {
        const res = await favoritesService.addFavorite(evId, event)
        if (res?.success) {
          setIsFavorite(true)
          setFavoriteObj(res.favorite || null)
          onFavoriteChange && onFavoriteChange(evId, true, res.favorite || null)
        }
      }
    } catch (err) {
      console.error('Favorite toggle failed', err)
    } finally {
      setProcessingFav(false)
    }
  }

  const onSubmitRegister = async (eSubmit) => {
    eSubmit?.preventDefault?.()
    if (isRestrictedUser) {
      alert('You cannot register for this event with your role.')
      return
    }
    if (isRegistered) {
      alert('You are already registered for this event.')
      return
    }
    setRegistering(true)
    try {
      const id = event?._id || event?.id || null
      if (!id) throw new Error('Missing event id')
      const res = await createRegistration(id, { name: form.name, email: form.email })
      if (res?.success) {
        setIsRegistered(true)
        setIsOnWaitlist(false) // Remove from waitlist if they were on it
        onRegistered && onRegistered(res.registration)
        alert('Registration successful!')
        onClose && onClose()
      } else {
        // Check if event is full and offer waitlist
        if (res?.error && res.error.includes('capacity')) {
          const shouldJoinWaitlist = window.confirm('This event is at full capacity. Would you like to join the waitlist?')
          if (shouldJoinWaitlist) {
            await handleJoinWaitlist()
          }
        } else {
          alert(res?.error || 'Registration failed')
        }
      }
    } catch (err) {
      console.error(err)
      alert(err?.message || 'Registration failed')
    } finally {
      setRegistering(false)
    }
  }

  const handleJoinWaitlist = async () => {
    if (isRestrictedUser) {
      alert('You cannot join the waitlist for this event with your role.')
      return
    }
    setJoiningWaitlist(true)
    try {
      const id = event?._id || event?.id
      if (!id) throw new Error('Missing event id')
      const res = await joinWaitlist(id)
      if (res?.success) {
        setIsOnWaitlist(true)
        alert('You have been added to the waitlist! You will be notified by email if a spot becomes available.')
      } else {
        alert(res?.message || 'Failed to join waitlist')
      }
    } catch (err) {
      console.error(err)
      alert(err?.message || 'Failed to join waitlist')
    } finally {
      setJoiningWaitlist(false)
    }
  }

  const handleLeaveWaitlist = async () => {
    if (!window.confirm('Are you sure you want to leave the waitlist?')) return
    setLeavingWaitlist(true)
    try {
      const id = event?._id || event?.id
      if (!id) throw new Error('Missing event id')
      const res = await leaveWaitlist(id)
      if (res?.success) {
        setIsOnWaitlist(false)
        setWaitlistPosition(null)
        alert('You have been removed from the waitlist.')
      } else {
        alert(res?.message || 'Failed to leave waitlist')
      }
    } catch (err) {
      console.error(err)
      alert(err?.message || 'Failed to leave waitlist')
    } finally {
      setLeavingWaitlist(false)
    }
  }

  // Generate & download QR code for external visitor access (Bazaar / Conference)
  const handleGenerateExternalQR = async () => {
    try {
      const evType = String(type || '').toLowerCase()
      if (!['bazaar','conference'].includes(evType)) {
        alert('QR codes for external visitors are only supported for Bazaars and Career Fairs/Conferences.')
        return
      }
      const evId = event?._id || event?.id
      if (!evId) throw new Error('Missing event id')
      // Encode a simple token (backend should validate pattern: EXTVISITOR|eventId|timestamp)
      const raw = `EXTVISITOR|${evId}|${Date.now()}`
      const token = btoa(raw)
      const verifyUrl = `${window.location.origin}/verify-entry?token=${token}`
      const qrEndpoint = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(verifyUrl)}`
      const resp = await fetch(qrEndpoint)
      if (!resp.ok) throw new Error('Failed to fetch QR image')
      const blob = await resp.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const safeName = String(title || 'event').replace(/[^a-z0-9]+/gi,'-').toLowerCase()
      a.href = url
      a.download = `external-visitor-${safeName}-qr.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('External QR generation failed', err)
      alert(err?.message || 'Failed to generate QR code')
    }
  }

  const eventHasPassed = () => {
    const now = new Date()
    if (endDateSource) {
      const endDate = new Date(endDateSource)
      return !isNaN(endDate.getTime()) && endDate < now
    }
    if (dateSource) {
      const startDate = new Date(dateSource)
      return !isNaN(startDate.getTime()) && startDate < now
    }
    return false
  }

  const canArchive = (user?.role === 'EventOffice' || user?.role === 'Admin') && eventHasPassed() && !event.archived && !event.isArchived

  const handleArchive = async () => {
    const id = event._id || event.id
    if (!id) return
    try {
      setArchiving(true)
      const resp = await archiveEvent(id)
      if (resp?.success) {
        if (onArchived) {
          onArchived(id)
        }
        onClose && onClose()
      } else {
        alert(resp?.error || 'Failed to archive event')
      }
    } catch (err) {
      alert(err?.message || 'Failed to archive event')
    } finally {
      setArchiving(false)
    }
  }

  // Registration restriction: if user's role is in event.restrictedTo, disable registration
  const normalize = (r) => {
    const lower = String(r || '').toLowerCase().trim();
    return lower.endsWith('s') ? lower.slice(0, -1) : lower;
  };
  const restrictedRoles = Array.isArray(event.restrictedTo) ? event.restrictedTo.map(normalize) : [];
  const userRoleNorm = normalize(user?.role);
  const isRestrictedUser = !!userRoleNorm && restrictedRoles.includes(userRoleNorm);

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60" onClick={() => onClose && onClose()} aria-modal="true" role="dialog">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-auto bg-white rounded-xl p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          {/* Image column with QR button underneath */}
          <div className="flex flex-col items-start">
            {img ? (
              <img src={img} alt={title} className="w-36 h-24 object-cover rounded" />
            ) : (
              <div className="w-36 h-24 bg-slate-100 rounded" />
            )}
            {user?.role === 'EventOffice' && ['bazaar','conference'].includes(String(type||'').toLowerCase()) && (
              <button
                onClick={handleGenerateExternalQR}
                className="mt-2 group flex items-center gap-2 text-[11px] font-semibold px-3 py-2 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white shadow focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors w-36 justify-center"
                title="Download QR code for external visitor entry"
                aria-label="Generate external visitor QR code"
              >
                <FaQrcode className="w-4 h-4" />
                <span>External Visitor QR</span>
              </button>
            )}
          </div>
          {/* Text details */}
          <div className="flex-1">
            <h2 className="text-xl font-semibold">{title}</h2>
            <div className="text-sm text-slate-600">{type}{location ? ` • ${location}` : ''}</div>
            {d && <div className="text-xs text-slate-500 mt-1">{d.toLocaleString()}{e && !isNaN(e.getTime()) ? ` — ${e.toLocaleString()}` : ''}</div>}
          </div>
          {/* Action buttons */}
          <div className="flex items-center gap-2">
            <button onClick={toggleFavorite} className="bg-slate-100 p-2 rounded" aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}>
              {isFavorite ? <FaHeart className="text-rose-400" /> : <FaRegHeart />}
            </button>
            {canArchive && (
              <button 
                onClick={handleArchive} 
                disabled={archiving}
                className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white p-2 rounded flex items-center gap-1"
                title="Archive event"
              >
                <ArchiveBoxIcon className="w-4 h-4" />
                {archiving ? 'Archiving...' : 'Archive'}
              </button>
            )}
            {onDelete && (
              <button onClick={() => { if (window.confirm('Delete this event?')) onDelete(event._id || event.id) }} className="text-sm text-red-600">Delete</button>
            )}
            <button onClick={() => onClose && onClose()} className="text-sm text-slate-600">Close</button>
          </div>
        </div>

        <div className="mt-4 text-slate-700">
          {user && ['EventOffice','Admin'].includes(String(user.role)) && Array.isArray(event.vendors) && event.vendors.length > 0 && (
            <div className="mb-4 border border-slate-200 rounded p-3 bg-slate-50">
              <div className="text-xs font-semibold mb-2 flex items-center justify-between">
                <span>Vendor Documents</span>
                <span className="text-[10px] text-slate-500">(click View to load)</span>
              </div>
              <ul className="space-y-2">
                {event.vendors.map((v, idx) => (
                  <VendorDocsItem key={v._id || v.id || v.email || idx} vendor={v} />
                ))}
              </ul>
            </div>
          )}
          <div className="mb-3 text-sm bg-slate-50 p-3 rounded">{description || 'No additional details provided.'}</div>

          {/* Meta grid */}
          <div className="grid grid-cols-2 gap-3 text-xs text-slate-700 mb-4">
            <div>
              <div className="text-[11px] text-slate-500">Type</div>
              <div className="font-medium">{type}</div>
            </div>
            {event.location && (
              <div>
                <div className="text-[11px] text-slate-500">Location</div>
                <div className="font-medium truncate">{location}</div>
              </div>
            )}
            {typeof event.price !== 'undefined' && (
              <div>
                <div className="text-[11px] text-slate-500">Price</div>
                <div className="font-medium">{event.price === null ? 'Free' : String(event.price)}</div>
              </div>
            )}
            {typeof event.capacity !== 'undefined' && event.capacity > 0 && (
              <div>
                <div className="text-[11px] text-slate-500">Capacity</div>
                <div className="font-medium flex items-center gap-1">
                  <FaUsers className="w-3 h-3 text-slate-400" />
                  <span>{registeredCount || 0}/{String(event.capacity)}</span>
                  {registeredCount >= event.capacity && (
                    <span className="ml-1 text-[10px] px-1.5 py-0.5 bg-red-100 text-red-600 rounded-full">Full</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Vendors */}
          {Array.isArray(event.vendors) && event.vendors.length > 0 && (
            <div className="mb-4">
              <div className="text-xs text-slate-500 mb-2">Vendors ({event.vendors.length})</div>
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

          {/* Professor / extra fields */}
          {(event.fullAgenda || event.facultyResponsible || event.participatingProfessors || event.requirements) && (
            <div className="mt-2 pt-2 border-t border-slate-200">
              {event.fullAgenda && (
                <>
                  <div className="text-xs text-slate-500 mb-2">Full agenda</div>
                  <div className="prose-sm text-sm text-slate-800 mb-3 p-3 bg-slate-100 rounded">{event.fullAgenda}</div>
                </>
              )}

              {event.facultyResponsible && (
                <div className="mb-2">
                  <div className="text-xs text-slate-500">Faculty Responsible</div>
                  <div className="text-sm text-slate-800 p-2 bg-slate-100 rounded">{event.facultyResponsible}</div>
                </div>
              )}

              {event.participatingProfessors && (
                <div className="mb-2">
                  <div className="text-xs text-slate-500">Professors Participating</div>
                  <div className="text-sm text-slate-800 p-2 bg-slate-100 rounded">{(Array.isArray(event.participatingProfessors) ? event.participatingProfessors.join(', ') : String(event.participatingProfessors)) || '—'}</div>
                </div>
              )}

              {event.requirements && (
                <div className="mb-2">
                  <div className="text-xs text-slate-500">Requirements</div>
                  <div className="text-sm text-slate-800 p-2 bg-slate-100 rounded">{event.requirements}</div>
                </div>
              )}
            </div>
          )}

          {/* Registration Status Banner */}
          {isRegistered && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-sm font-medium text-green-800">You are registered for this event</span>
            </div>
          )}

          {/* Waitlist Status Banner */}
          {isOnWaitlist && !isRegistered && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <FaClock className="w-4 h-4 text-amber-600" />
                <span className="text-sm font-medium text-amber-800">You are on the waitlist</span>
              </div>
              {waitlistPosition && (
                <p className="text-xs text-amber-700 ml-6">Position: #{waitlistPosition}</p>
              )}
              <p className="text-xs text-amber-600 ml-6 mt-1">You'll be notified by email if a spot becomes available</p>
              <button
                onClick={handleLeaveWaitlist}
                disabled={leavingWaitlist}
                className="mt-2 ml-6 text-xs text-amber-700 underline hover:text-amber-800 disabled:opacity-50"
              >
                {leavingWaitlist ? 'Leaving...' : 'Leave waitlist'}
              </button>
            </div>
          )}

          {/* Simple inline register form */}
          {!isRegistered && !isOnWaitlist && (
            <form onSubmit={onSubmitRegister} className="space-y-3">
              <div className="text-sm font-semibold">Register</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <input placeholder="Name" value={form.name} onChange={(e) => setForm(s => ({ ...s, name: e.target.value }))} className="px-3 py-2 border rounded" disabled={isRestrictedUser || checkingStatus} />
                <input placeholder="Email" value={form.email} onChange={(e) => setForm(s => ({ ...s, email: e.target.value }))} className="px-3 py-2 border rounded" disabled={isRestrictedUser || checkingStatus} />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button type="button" onClick={() => onClose && onClose()} className="px-4 py-2 border rounded">Cancel</button>
                <button 
                  type="submit" 
                  disabled={registering || isRestrictedUser || checkingStatus} 
                  className="px-4 py-2 bg-[#4F4CEE] text-white rounded disabled:opacity-50"
                >
                  {checkingStatus ? 'Checking...' : (isRestrictedUser ? 'Restricted' : (registering ? 'Registering...' : 'Register'))}
                </button>
              </div>
            </form>
          )}

          {/* Waitlist Join Button - Show if not registered and not on waitlist */}
          {!isRegistered && !isOnWaitlist && event.capacity && registeredCount >= event.capacity && (
            <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <FaUsers className="w-4 h-4 text-slate-500" />
                <span className="text-sm font-medium text-slate-700">Event is at full capacity</span>
              </div>
              <p className="text-xs text-slate-600 mb-3">
                Join the waitlist to be notified if a spot becomes available. All waitlisted users will be notified simultaneously when someone cancels.
              </p>
              <button
                onClick={handleJoinWaitlist}
                disabled={joiningWaitlist || isRestrictedUser}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded disabled:opacity-50 text-sm font-medium"
              >
                {joiningWaitlist ? 'Joining...' : 'Join Waitlist'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Inline component for vendor documents fetch/display
function VendorDocsItem({ vendor }) {
  const [loading, setLoading] = React.useState(false)
  const [docs, setDocs] = React.useState(null)
  const [error, setError] = React.useState('')
  const id = vendor._id || vendor.id
  const name = vendor.name || vendor.CompanyName || vendor.email || 'Vendor'

  const load = async () => {
    if (!id) {
      setError('Missing vendor id')
      return
    }
    setLoading(true); setError('')
    try {
      const mod = await import('../../services/vendorDocumentsService.js')
      const res = await mod.getVendorDocumentsForReview(id)
      if (res.success) setDocs(res.data)
      else setError(res.error || 'Failed')
    } catch (err) {
      setError(err?.message || 'Failed to load documents')
    } finally {
      setLoading(false)
    }
  }

  return (
    <li className="text-xs flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="font-medium truncate" title={name}>{name}</span>
        <button
          onClick={load}
          disabled={loading}
          className="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] disabled:opacity-50"
        >{loading ? 'Loading...' : docs ? 'Refresh' : 'View'}</button>
      </div>
      {error && <div className="text-red-500 text-[11px]">{error}</div>}
      {docs && (
        <div className="grid grid-cols-3 gap-2 mt-1">
          {['taxCard','companyLogo','profilePicture'].map(key => {
            const item = docs[key]
            if (!item || !item.url) return (
              <div key={key} className="p-2 bg-white border rounded text-[10px] text-slate-400">{key}: —</div>
            )
            const isImage = /\.(png|jpg|jpeg|gif|webp)$/i.test(item.url)
            const isPdf = /\.pdf$/i.test(item.url)
            return (
              <div key={key} className="p-2 bg-white border rounded flex flex-col gap-1">
                <div className="text-[10px] font-semibold truncate" title={key}>{key}</div>
                {isImage && <img src={item.url} alt={key} className="h-12 w-full object-cover rounded" />}
                {isPdf && <div className="text-[10px] text-slate-600">PDF document</div>}
                {!isImage && !isPdf && <div className="text-[10px] text-slate-600">File</div>}
                <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-[10px] text-indigo-600 underline">Open</a>
                <a href={item.url} download className="text-[10px] text-slate-600 underline">Download</a>
              </div>
            )
          })}
        </div>
      )}
    </li>
  )
}
