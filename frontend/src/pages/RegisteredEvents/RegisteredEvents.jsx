// ...existing code...
import React, { useEffect, useState } from 'react'
import HeroSection from '../../components/landing/HeroSection'
import FilterBar from '../../components/RegisteredEvents/FilterBar'
import EventCard from '../../components/RegisteredEvents/EventCard'
import { getMyRegistrations, registrationToEvent, cancelRegistration } from '../../services/registrationsService'
import Pagination from "../../components/RegisteredEvents/Pagination";
import toast from 'react-hot-toast'
import ConfirmationModal from '../../components/ui/ConfirmationModal'

// ...existing code...

const RegisteredEvents = () => {
  const [events, setEvents] = useState([])
  const [when, setWhen] = useState('all') // kept for UI consistency; currently only filters time on event startDate after mapping
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ page: 1, limit: 6, total: 0 })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [apiNotReady, setApiNotReady] = useState(false)
  const [confirmModal, setConfirmModal] = useState({ open: false, event: null })

  const load = async (p = 1, w = when) => {
    setLoading(true)
    setError(null)
    try {
      const res = await getMyRegistrations({ page: p, limit: 6, status: 'Registered' })
      if (res?.notReady) {
        setApiNotReady(true)
        setError(res.message)
        setEvents([])
        setPagination({ page: p, limit: 6, total: 0 })
        return
      }
      if (res?.success) {
        // Map registrations to event-like objects
        const list = (res.items || []).map(registrationToEvent).filter(Boolean)
        // Apply simple time filtering client-side if when != all
        const now = new Date()
        const filtered = list.filter(ev => {
          if (!ev.startDate) return true
            const sd = new Date(ev.startDate)
            if (w === 'upcoming') return sd >= now
            if (w === 'past') return sd < now
            return true
        })
        setEvents(filtered)
        setPagination(res.pagination || { page: p, limit: 6, total: filtered.length })
        setPage(p)
      } else {
        setEvents([])
        setPagination({ page: p, limit: 6, total: 0 })
      }
    } catch (err) {
      setError(err?.message || 'Failed to load events')
      setEvents([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(1, when)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [when])

  const goPrev = () => {
    if (page > 1) load(page - 1, when)
  }

  const goNext = () => {
    const last = Math.max(1, Math.ceil((pagination.total || 0) / (pagination.limit || 6)))
    if (page < last) load(page + 1, when)
  }

  const handleCancel = (event) => {
    const now = new Date()
    const startDate = new Date(event.startDate)
    
    if (startDate < now) {
      toast.error("You can only cancel upcoming events.")
      return
    }

    setConfirmModal({ open: true, event })
  }

  const confirmCancellation = async () => {
    const event = confirmModal.event
    if (!event) return
    
    const id = event._id || event.id
    const toastId = toast.loading('Cancelling registration...')
    try {
      const res = await cancelRegistration(id)
      if (res.success) {
        toast.success('Registration cancelled successfully', { id: toastId })
        load(page, when)
      } else {
        toast.error(res.message || 'Failed to cancel', { id: toastId })
      }
    } catch (err) {
      toast.error('Failed to cancel registration', { id: toastId })
    }
  }

  // Inline details are handled inside EventCard (same as normal events)

  return (
    <div className="min-h-screen bg-var text-text-var">
      <HeroSection compact />

      <ConfirmationModal
        isOpen={confirmModal.open}
        onClose={() => setConfirmModal({ open: false, event: null })}
        onConfirm={confirmCancellation}
        title="Cancel Registration"
        message={`Are you sure you want to cancel your registration for "${confirmModal.event?.name || confirmModal.event?.title}"? Refunds will be credited to your wallet.`}
        confirmText="Yes, Cancel"
        isDangerous={true}
      />

      <main className="max-w-6xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-text-var mb-6 font-brand">Registered events</h2>
        <div className="flex items-center justify-end mb-4">
          <FilterBar when={when} setWhen={setWhen} />
        </div>

        {loading && <div className="text-sm muted mb-4">Loading registered events...</div>}
        {apiNotReady && !loading && (
          <div className="text-sm text-amber-400 mb-4">
            Registered events API not ready or you are not authenticated. No dummy data shown.
          </div>
        )}
        {error && !apiNotReady && <div className="text-sm text-red-400 mb-4">{error}</div>}

        <section>
          {events && events.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4">
              {events.map((e) => (
                <div key={e.id || e._id} className="flex justify-center" style={{ width: 285 }}>
                  <EventCard 
                    event={e} 
                    showRating={true}
                    onDelete={() => load(page, when)}
                  />
                </div>
              ))}
            </div>
          ) : (
            !loading && !apiNotReady && <div className="text-sm muted">No registered events found</div>
          )}
        </section>

        <footer className="mt-6 flex items-center justify-center gap-3">
          <button
            onClick={goPrev}
            disabled={page <= 1}
            className="px-3 py-1 bg-input-surface text-text-var disabled:opacity-50 rounded"
          >
            Prev
          </button>

          <span className="px-3 py-1 bg-card-surface rounded text-sm">
            Page {page} / {Math.max(1, Math.ceil((pagination.total || 0) / (pagination.limit || 6)))}
          </span>

          <button
            onClick={goNext}
            disabled={page >= Math.max(1, Math.ceil((pagination.total || 0) / (pagination.limit || 6)))}
            className="px-3 py-1 bg-input-surface text-text-var disabled:opacity-50 rounded"
          >
            Next
          </button>
        </footer>
      </main>
    </div>
  )
}

export default RegisteredEvents