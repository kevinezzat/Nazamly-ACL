import React, { useEffect, useState, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Sidebar from '../../components/Admin/sidebarAdmin'
import { SearchFilterBar } from '../../components/ui'
import EventCard from '../../components/landing/EventCard'
import { getEvents, deleteEvent } from '../../services/eventsService'
import useAuth from '../../hooks/useAuth'
import { toast } from 'react-hot-toast'

/**
 * Admin Events: mirror of EventsOffice EOEvents but with Admin sidebar
 * and admin-only delete capability.
 */
const AdminEvents = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [date, setDate] = useState('')
  const [type, setType] = useState('')
  // Sort state - default to date earliest first
  const [sortValue, setSortValue] = useState('startDate_asc')
  const [sortBy, setSortBy] = useState('startDate')
  const [sortOrder, setSortOrder] = useState('asc')

  const handleSortChange = (value, newSortBy, newSortOrder) => {
    setSortValue(value)
    setSortBy(newSortBy)
    setSortOrder(newSortOrder)
    setCurrentPage(1)
    fetchEvents({
      search: query || undefined,
      startDate: date ? new Date(date).toISOString() : undefined,
      type: type || undefined,
    }, 1, newSortBy, newSortOrder)
  }

  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const location = useLocation()
  const [refreshedFromNavState, setRefreshedFromNavState] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 8
  const [totalPages, setTotalPages] = useState(1)

  // Track initial render to avoid duplicate fetches
  const isFirstQuery = useRef(true)
  const isFirstDate = useRef(true)

  const fetchEvents = async (opts = {}, page = 1, sortByParam = sortBy, sortOrderParam = sortOrder) => {
    setLoading(true)
    setError(null)
    try {
      const params = {
        status: 'Published',
        sortBy: sortByParam,
        sortOrder: sortOrderParam,
        limit: itemsPerPage,
        page: page,
        isArchived: false,
        excludeTypes: 'GymSession',
      }
      if (opts.search) params.search = opts.search
      if (opts.location) params.location = opts.location
      if (opts.eventName) params.eventName = opts.eventName
      if (opts.professorName) params.professorName = opts.professorName
      if (opts.type) params.type = opts.type
      if (opts.startDate) params.startDateFrom = opts.startDate

      const { items, meta } = await getEvents(params, { useCache: false })
      setEvents(items || [])
      if (meta) {
        const pages = meta.pages || meta.totalPages || 1
        setTotalPages(pages)
      } else {
        setTotalPages(1)
      }
    } catch (err) {
      setError(err?.message || 'Failed to load events')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchEvents({}, 1) }, [])

  useEffect(() => {
    if (refreshedFromNavState) return
    try {
      const active = location?.state?.activeItem
      if (active === 'bazaars' || active === 'trips' || active === 'conferences') {
        fetchEvents({}, currentPage)
        setRefreshedFromNavState(true)
      }
    } catch (error) {
      // keep logged for debugging
  console.debug('AdminEvents fetchEvents error:', error)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state])

  // Debounced auto-search when typing in query
  const searchDebounce = useRef(null)
  useEffect(() => {
    if (isFirstQuery.current) {
      isFirstQuery.current = false
      return
    }
    if (searchDebounce.current) clearTimeout(searchDebounce.current)
    searchDebounce.current = setTimeout(() => {
      setCurrentPage(1)
      fetchEvents({
        search: query || undefined,
        startDate: date ? new Date(date).toISOString() : undefined,
        type: type || undefined,
      }, 1)
    }, 450)
    return () => {
      if (searchDebounce.current) clearTimeout(searchDebounce.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  const handleSubmit = (e) => {
    e?.preventDefault?.()
    setCurrentPage(1)
    fetchEvents({
      search: query || undefined,
      startDate: date ? new Date(date).toISOString() : undefined,
      type: type || undefined,
    }, 1)
  }

  // Immediate fetch on type change (no need to press Search)
  const handleTypeChange = (e) => {
    const v = e?.target?.value ?? ''
    setType(v)
    setCurrentPage(1)
    fetchEvents({
      search: query || undefined,
      startDate: date ? new Date(date).toISOString() : undefined,
      type: v || undefined,
    }, 1)
  }

  // Admin-only: delete an event on the server and remove from list
  const handleDelete = async (id) => {
    if (user?.role !== 'Admin') {
      toast.error('Only admins can delete events.')
      return
    }
    if (!window.confirm('Are you sure you want to delete this event? This action cannot be undone.')) return
    try {
      setLoading(true)
      const response = await deleteEvent(id)
      if (response?.success) {
        setEvents((prev) => prev.filter((e) => (e._id || e.id) !== id))
        toast.success('Event deleted successfully')
      } else {
        const errorMsg = response?.error || 'Failed to delete event'
        setError(errorMsg)
        toast.error(errorMsg)
      }
    } catch (err) {
      console.error('Failed to delete event', err)
      const errorMsg = err?.message || 'Failed to delete event'
      setError(errorMsg)
      toast.error(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  // Auto-refetch when date or type changes
  useEffect(() => {
    if (isFirstDate.current) {
      isFirstDate.current = false
      return
    }
    setCurrentPage(1)
    fetchEvents({
      search: query || undefined,
      startDate: date ? new Date(date).toISOString() : undefined,
      type: type || undefined,
    }, 1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date])

  // Sidebar routing: navigate to other admin sections
  const handleSidebarSelect = (item) => {
    const id = item?.id
    if (id === 'users') {
      navigate('/admin')
      return
    }
    if (id === 'events') {
      navigate('/admin/events')
      return
    }
    if (id === 'reports-attendees') {
      navigate('/admin/reports')
      return
    }
    if (id === 'reports-sales') {
      navigate('/admin/sales-report')
      return
    }
    if (id === 'bazaar') {
      navigate('/admin/bazaars')
      return
    }
    if (id === 'booths') {
      navigate('/admin/booths')
      return
    }
  }

  // Fetch when page changes (server-side pagination)
  const handlePageChange = (newPage) => {
    setCurrentPage(newPage)
    fetchEvents({
      search: query || undefined,
      startDate: date ? new Date(date).toISOString() : undefined,
      type: type || undefined,
    }, newPage)
  }

  return (
    <div className="min-h-screen flex transition-colors duration-300" style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-main)' }}>
  <Sidebar activeId={'events'} onSelect={handleSidebarSelect} />

      <div className="flex-1 p-6">
        <h2 className="text-2xl font-bold mb-4" style={{ color: 'var(--text-main)' }}>Events (Admin)</h2>

            <div className="mb-12 text-sm relative z-50">
          <SearchFilterBar
            absolute={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            dateValue={date}
            onDateChange={(e) => setDate(e.target.value)}
            typeValue={type}
            onTypeChange={handleTypeChange}
            onSubmit={handleSubmit}
            showSort={true}
            sortValue={sortValue}
            onSortChange={handleSortChange}
            placeholder="Search by event name, professor, location..."
            className="text-sm"
            style={{ width: 996, height: 44 }}
          />
        </div>

        {loading && <div style={{ color: 'var(--text-muted)' }}>Loading events...</div>}
        {error && <div className="text-red-400">{error}</div>}
        {events.length === 0 && !loading && (
          <div style={{ color: 'var(--text-muted)' }}>No upcoming or ongoing events found.</div>
        )}

        <div className="mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 justify-items-center">
            {events.map((ev) => (
                <div key={ev._id || ev.id} className="w-full flex justify-center">
                  <EventCard
                    event={ev}
                    onDeleted={(id) => handleDelete(id)}
                  />
                </div>
              ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                className="px-3 py-2 rounded-md disabled:opacity-40"
                style={{ backgroundColor: 'var(--card-bg)', color: 'var(--text-main)', border: '1px solid var(--border-color)' }}
                onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1 || loading}
              >
                Prev
              </button>
              <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Page {currentPage} of {totalPages}
              </div>
              <button
                className="px-3 py-2 rounded-md disabled:opacity-40"
                style={{ backgroundColor: 'var(--card-bg)', color: 'var(--text-main)', border: '1px solid var(--border-color)' }}
                onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages || loading}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default AdminEvents
