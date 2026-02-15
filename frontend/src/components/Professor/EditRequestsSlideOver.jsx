import React from 'react'
import { createPortal } from 'react-dom'
import { XMarkIcon } from '@heroicons/react/20/solid'
import eventsService from '../../services/eventsService'

const RequestItem = ({ r }) => {
  if (!r) return null
  const when = r.createdAt ? new Date(r.createdAt).toLocaleString() : null
  return (
    <div className="mb-3 p-3 rounded border bg-white/95 dark:bg-slate-800 border-slate-200 dark:border-slate-700">
      {r.title && <div className="font-medium text-sm mb-1 text-slate-900 dark:text-slate-100">{r.title}</div>}
      <div className="text-sm text-slate-900 dark:text-slate-100 whitespace-pre-wrap">{r.message || r.request || String(r)}</div>
      {when && <div className="text-xs muted mt-1 text-slate-600 dark:text-slate-400">{when}</div>}
    </div>
  )
}

const EditRequestsSlideOver = ({ open, onClose, eventId, event }) => {
  const [loading, setLoading] = React.useState(false)
  const [data, setData] = React.useState(event || null)
  const mounted = React.useRef(true)

  React.useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  React.useEffect(() => {
    if (!open) return
    // If we already have editRequests or rejectionReason, no need to fetch
    if (data && (data.editRequests || data.rejectionReason)) return
    if (!eventId) return
    setLoading(true)
    eventsService.getEventById(eventId).then((res) => {
      if (!mounted.current) return
      if (res && res.success && res.data) setData(res.data)
      else if (res && res.data) setData(res.data)
    }).catch(() => {}).finally(() => {
      if (!mounted.current) return
      setLoading(false)
    })
  }, [open, eventId])

  if (!open) return null

  // Backend may store editRequests as a string (single request) or as an array.
  // Normalize to an array so the UI can render consistently.
  const rawEditRequests = data && data.editRequests
  const editRequests = Array.isArray(rawEditRequests) ? rawEditRequests : (rawEditRequests ? [rawEditRequests] : [])
  const rejection = (data && (data.rejectionReason || data.rejection)) || null

  const modal = (
    <div className="fixed inset-0 flex items-center justify-center" style={{ zIndex: 200000 }}>
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      <div className="relative w-full max-w-lg mx-4 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-lg shadow-xl overflow-hidden">
        <div className="flex items-center justify-between p-3 border-b border-slate-200 dark:border-slate-700">
          <div>
            <h3 className="text-md font-semibold">Requested Edits</h3>
            <div className="text-sm muted">View requested edits and rejection reason for this workshop</div>
          </div>
          <button onClick={onClose} className="ml-4 bg-white/80 hover:bg-white px-2 py-1 rounded text-slate-700 dark:text-slate-200" aria-label="Close">
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 max-h-[60vh] overflow-auto">
          {loading && <div className="text-sm muted">Loading…</div>}

          {!loading && rejection && (
            <div className="mb-4 p-3 rounded border border-red-200 bg-red-50 text-sm text-red-800">
              <div className="font-semibold">Rejection reason</div>
              <div className="mt-1">{String(rejection)}</div>
            </div>
          )}

          {!loading && Array.isArray(editRequests) && editRequests.length > 0 && (
            <div>
              <div className="text-sm muted mb-3">Edit requests</div>
              <div>
                {editRequests.map((r, idx) => (
                  <RequestItem key={r._id || r.id || idx} r={r} />
                ))}
              </div>
            </div>
          )}

          {!loading && (!rejection && (!Array.isArray(editRequests) || editRequests.length === 0)) && (
            <div className="text-sm muted">No edit requests or rejection recorded for this workshop.</div>
          )}
        </div>
      </div>
    </div>
  )

  return createPortal(modal, document.body)
}

export default EditRequestsSlideOver
