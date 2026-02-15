import React, { useEffect, useState } from 'react'
import HeroSection from '../../components/landing/HeroSection'
import EventCard from '../../components/RegisteredEvents/EventCard'
import { getMyFavorites, favoriteToEvent } from '../../services/favoritesService'

const Favorites = () => {
  const [events, setEvents] = useState([])
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ page: 1, limit: 6, total: 0 })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [apiNotReady, setApiNotReady] = useState(false)

  const load = async (p = 1) => {
    setLoading(true)
    setError(null)
    try {
      const res = await getMyFavorites({ page: p, limit: 6 })
      if (res?.notReady) {
        setApiNotReady(true)
        setError(res.message)
        setEvents([])
        setPagination({ page: p, limit: 6, total: 0 })
        return
      }
      if (res?.success) {
        const list = (res.items || []).map(favoriteToEvent).filter(Boolean)
        setEvents(list)
        setPagination(res.pagination || { page: p, limit: 6, total: list.length })
        setPage(p)
      } else {
        setEvents([])
        setPagination({ page: p, limit: 6, total: 0 })
      }
    } catch (err) {
      setError(err?.message || 'Failed to load favorites')
      setEvents([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load(1) }, [])

  // Listen for favorites changes from other components and reload
  React.useEffect(() => {
    const onFavChanged = () => { load(1) }
    window.addEventListener('favoritesChanged', onFavChanged)
    return () => window.removeEventListener('favoritesChanged', onFavChanged)
  }, [])

  const goPrev = () => { if (page > 1) load(page - 1) }
  const goNext = () => {
    const last = Math.max(1, Math.ceil((pagination.total || 0) / (pagination.limit || 6)))
    if (page < last) load(page + 1)
  }

  return (
    <div className="min-h-screen bg-var text-text-var">
      <HeroSection compact />

      <main className="max-w-6xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-text-var mb-6 font-brand">My favorites</h2>

        {loading && <div className="text-sm muted mb-4">Loading favorites...</div>}
        {apiNotReady && !loading && (
          <div className="text-sm text-amber-400 mb-4">
            Favorites API not ready or you are not authenticated. No data shown.
          </div>
        )}
        {error && !apiNotReady && <div className="text-sm text-red-400 mb-4">{error}</div>}

        <section>
          {events && events.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4">
              {events.map((e) => (
                <div key={e.id || e._id} className="flex justify-center" style={{ width: 285 }}>
                  <EventCard event={e} />
                </div>
              ))}
            </div>
          ) : (
            !loading && !apiNotReady && <div className="text-sm muted">No favorites yet — add events to your favorites to see them here.</div>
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

export default Favorites
