import React from 'react'
import { createPortal } from 'react-dom'
import { XMarkIcon, CheckCircleIcon } from '@heroicons/react/20/solid'
import { FaCertificate, FaSpinner } from 'react-icons/fa'
import { getWorkshopParticipants } from '../../services/eventsService'
import { markAttendanceAndIssueCertificate } from '../../services/professorService'

const ParticipantItem = ({ p, onIssueCertificate, isEnded, processing }) => {
  if (!p) return null
  const user = p.user || {}
  const reg = p.registrationData || {}
  const name = `${reg.firstName || user.firstName || ''} ${reg.lastName || user.lastName || ''}`.trim() || user.name || reg.name || 'Participant'
  const when = p.registeredAt ? new Date(p.registeredAt).toLocaleString() : (p.createdAt ? new Date(p.createdAt).toLocaleString() : null)
  
  return (
    <div className="flex items-center justify-between gap-3 py-3 border-b border-slate-700/50">
      <div className="flex-1">
        <div className="font-medium text-slate-100">{name}</div>
        <div className="text-sm text-slate-300">{reg.email || user.email || 'No email'}</div>
        {reg.universityId && <div className="text-xs text-slate-400 mt-1">ID: {reg.universityId}</div>}
        {when && <div className="text-xs text-slate-400 mt-1">Registered: {when}</div>}
        <div className="mt-1">
          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
            p.status === 'Attended' ? 'bg-green-900 text-green-200' :
            p.status === 'Registered' ? 'bg-blue-900 text-blue-200' :
            p.status === 'Cancelled' ? 'bg-slate-600 text-slate-200' :
            'bg-red-900 text-red-200'
          }`}>
            {p.status}
          </span>
        </div>
      </div>
      
      <div>
        {p.status === 'Attended' ? (
          <span className="text-green-300 text-xs flex items-center gap-1 font-medium">
            <CheckCircleIcon className="w-4 h-4" /> Certificate Sent
          </span>
        ) : (
          <button
            onClick={() => onIssueCertificate(p)}
            disabled={!isEnded || p.status !== 'Registered' || processing}
            className={`flex items-center gap-1 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
              !isEnded
                ? 'bg-slate-600 text-slate-400 cursor-not-allowed'
                : p.status !== 'Registered'
                  ? 'bg-slate-600 text-slate-400 cursor-not-allowed'
                  : 'bg-purple-600 text-slate-100 hover:bg-purple-700 shadow-sm'
            }`}
            title={!isEnded ? "Workshop must end before issuing certificates" : ""}
          >
            {processing ? (
              <FaSpinner className="animate-spin" />
            ) : (
              <FaCertificate />
            )}
            <span>Issue Certificate</span>
          </button>
        )}
      </div>
    </div>
  )
}

const ParticipantsSlideOver = ({ open, onClose, eventId, event }) => {
  const [loading, setLoading] = React.useState(false)
  const [data, setData] = React.useState(event || null)
  const [processingId, setProcessingId] = React.useState(null)
  const mounted = React.useRef(true)

  React.useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  React.useEffect(() => {
    if (!open) return
    if (!eventId) return
    
    setLoading(true)
    getWorkshopParticipants(eventId).then((res) => {
      if (!mounted.current) return
      if (res && res.success && res.data) setData(res.data)
      else if (res && res.data) setData(res.data)
    }).catch(() => {}).finally(() => {
      if (!mounted.current) return
      setLoading(false)
    })
  }, [open, eventId])

  const handleIssueCertificate = async (participant) => {
    if (!window.confirm(`Issue certificate to ${participant.user.firstName || participant.user.name}? This will mark them as attended and send an email.`)) {
      return
    }

    setProcessingId(participant.user._id)
    try {
      await markAttendanceAndIssueCertificate(eventId, participant.user._id)
      
      // Update local state
      setData(prev => {
        if (!prev || !prev.participants) return prev
        return {
          ...prev,
          participants: prev.participants.map(p => {
            if (p.user._id === participant.user._id) {
              return { ...p, status: 'Attended' }
            }
            return p
          })
        }
      })
      alert('Certificate issued successfully!')
    } catch (err) {
      console.error('Failed to issue certificate', err)
      alert(err.response?.data?.message || 'Failed to issue certificate.')
    } finally {
      setProcessingId(null)
    }
  }

  if (!open) return null

  const participants = (data && data.participants) || []
  const stats = (data && data.stats) || {}
  const isEnded = event && (new Date(event.endDate || event.endsAt) < new Date())

  const modal = (
    <div className="fixed inset-0 flex items-center justify-center" style={{ zIndex: 200000 }}>
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      <div className="relative w-full max-w-2xl mx-4 bg-[#0D1024] text-slate-100 rounded-lg shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between p-4 border-b border-slate-700/50 bg-[#0D1024] z-10">
          <div>
            <h3 className="text-lg font-semibold text-slate-100">Participants</h3>
            <div className="text-sm text-slate-300">Manage attendance and certificates</div>
          </div>
          <button onClick={onClose} className="ml-4 bg-slate-700/50 hover:bg-slate-600/50 p-2 rounded-full text-slate-200 transition-colors" aria-label="Close">
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-0 overflow-auto flex-1">
          {loading && <div className="p-8 text-center text-sm text-slate-300">Loading participants...</div>}

          {!loading && stats && (
            <div className="p-4 bg-slate-900/30 border-b border-slate-700/50 grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-xs text-slate-300 uppercase tracking-wide font-semibold">Capacity</div>
                <div className="text-lg font-bold text-slate-100">{typeof stats.capacity !== 'undefined' && stats.capacity !== null ? String(stats.capacity) : 'Unlimited'}</div>
              </div>
              <div>
                <div className="text-xs text-slate-300 uppercase tracking-wide font-semibold">Registered</div>
                <div className="text-lg font-bold text-purple-400">{stats.totalRegistered || participants.length || 0}</div>
              </div>
              <div>
                <div className="text-xs text-slate-300 uppercase tracking-wide font-semibold">Remaining</div>
                <div className="text-lg font-bold text-slate-100">{typeof stats.remainingSpots !== 'undefined' && stats.remainingSpots !== null ? String(stats.remainingSpots) : 'Unlimited'}</div>
              </div>
            </div>
          )}

          {!loading && Array.isArray(participants) && participants.length > 0 && (
            <div className="divide-y divide-slate-700/50">
              {participants.map((p, idx) => (
                <div key={p._id || p.id || idx} className="px-4">
                  <ParticipantItem 
                    p={p} 
                    onIssueCertificate={handleIssueCertificate}
                    isEnded={isEnded}
                    processing={processingId === p.user._id}
                  />
                </div>
              ))}
            </div>
          )}

          {!loading && (!Array.isArray(participants) || participants.length === 0) && (
            <div className="p-12 text-center text-slate-300">No participants registered yet.</div>
          )}
        </div>
        
        <div className="p-4 border-t border-slate-700/50 bg-slate-900/30 text-xs text-slate-300 text-center">
          Certificates can only be issued after the workshop has ended.
        </div>
      </div>
    </div>
  )

  return createPortal(modal, document.body)
}

export default ParticipantsSlideOver
