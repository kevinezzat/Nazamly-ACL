import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sidebar } from '../../components/EventsOffice'
import GlassCard from '../../components/ui/GlassCard'
import { motion } from 'framer-motion'

// No local dummy workshops - rely on backend data

const WorkshopRequests = () => {
  const navigate = useNavigate()
  const [activeItem, setActiveItem] = useState('requests')
  const [searchQuery, setSearchQuery] = useState('')
  const [workshops, setWorkshops] = useState([])
  const [expanded, setExpanded] = useState(new Set())
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [reasonModal, setReasonModal] = useState({ open: false, mode: null, id: null, reason: '', submitting: false, error: null })
  // When backend supports pagination it should return meta/pagination with total counts
  const [serverTotal, setServerTotal] = useState(null)
  // Pagination
  const [page, setPage] = useState(0) // zero-based
  const [rowsPerPage, setRowsPerPage] = useState(10)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    // fetch from API via service — include current rowsPerPage and page so network shows correct limit
    import('../../services/workshopRequestsService').then(mod => {
      const { getWorkshopRequests } = mod
  // The backend expects a 1-based page index; UI uses zero-based `page`.
  // Send page + 1 so API receives pages starting at 1.
  // Pass filter status to API if not 'all'
  const requestParams = { 
    limit: rowsPerPage, 
    page: page + 1, 
    search: searchQuery 
  }
  
  // Add status filter if not 'all'
  if (filter && filter !== 'all') {
    requestParams.status = filter
  }
  
  getWorkshopRequests(requestParams).then(res => {
        if (!mounted) return
        if (res?.success) {
          // Ensure statuses are normalized to lowercase for UI checks
          const normalized = (res.data || []).map(w => ({ ...w, status: String(w.status || '').toLowerCase() }))
          setWorkshops(normalized)
          // Extract pagination total if backend returned pagination/meta
          const pag = res.pagination || null
          let totalCount = null
          if (pag) {
            totalCount = pag.total || pag.totalDocs || pag.count || pag.totalCount || (pag.meta && pag.meta.total) || null
          } else if (res.total || res.count) {
            totalCount = res.total || res.count || null
          }
          setServerTotal(totalCount)
          setError(null)
        } else {
          console.error('Failed to load workshop requests', res?.error)
          setError(res?.error || 'Failed to load workshop requests')
          setWorkshops([])
          setServerTotal(null)
        }
      }).catch(err => {
        console.error('Error fetching workshop requests', err)
        if (!mounted) return
        setError(err?.message || 'Error fetching workshop requests')
        setWorkshops([])
        setServerTotal(null)
      }).finally(() => mounted && setLoading(false))
    }).catch(err => {
      console.error('Failed to import workshopRequestsService', err)
      if (!mounted) return
      setWorkshops([])
      setLoading(false)
    })

    return () => { mounted = false }
  }, [rowsPerPage, page, searchQuery, filter])

  const handleSidebarSelect = (item) => {
    if (item.id === 'create-bazaar') { navigate('/eventsoffice/createbazaar'); return }
    if (item.id === 'create-trip') { navigate('/eventsoffice/createtrip'); return }
    if (item.id === 'create-conference') { navigate('/eventsoffice/createconference'); return }
    if (item.id === 'create-gym') { navigate('/eventsoffice/creategym'); return }
    setActiveItem(item.id)
  }

  const handleAccept = async (id) => {
    try {
      setLoading(true)
      const mod = await import('../../services/workshopRequestsService')
      // Use the semantic approve action (mapped to publish in the service)
      const res = await mod.approveWorkshopRequest(id)
      if (res?.success) {
        setWorkshops(ws => ws.map(w => w.id === id ? { ...w, status: 'published' } : w))
        setError(null)
      } else {
        console.error('Accept (publish) failed', res?.error)
        setError(res?.error || 'Failed to accept (publish) workshop')
      }
    } catch (err) {
      console.error('Error accepting (publishing) workshop', err)
      setError(err?.message || 'Error accepting (publishing) workshop')
    } finally {
      setLoading(false)
    }
  }

  const handlePublish = async (id) => {
    try {
      setLoading(true)
      const mod = await import('../../services/workshopRequestsService')
      const res = await mod.publishWorkshop(id)
      if (res?.success) {
        setWorkshops(ws => ws.map(w => w.id === id ? { ...w, status: 'published' } : w))
        setError(null)
      } else {
        console.error('Publish failed', res?.error)
        setError(res?.error || 'Failed to publish workshop')
      }
    } catch (err) {
      console.error('Error publishing workshop', err)
      setError(err?.message || 'Error publishing workshop')
    } finally {
      setLoading(false)
    }
  }

  const openRejectModal = (id) => {
    setReasonModal({ open: true, mode: 'reject', id, reason: '', submitting: false, error: null })
  }

  const openEditRequestModal = (id) => {
    setReasonModal({ open: true, mode: 'edit', id, reason: '', submitting: false, error: null })
  }

  const closeReasonModal = () => setReasonModal(r => ({ ...r, open: false }))

  const submitReasonModal = async () => {
    const reason = (reasonModal.reason || '').trim()
    if (!reason || reason.length < 10) {
      setReasonModal(r => ({ ...r, error: 'Reason must be at least 10 characters long.' }))
      return
    }
    try {
      setReasonModal(r => ({ ...r, submitting: true, error: null }))
      setLoading(true)
      const mod = await import('../../services/workshopRequestsService')
      if (reasonModal.mode === 'reject') {
        const res = await mod.rejectWorkshopRequest(reasonModal.id, reason)
        if (res?.success) {
          setWorkshops(ws => ws.map(w => w.id === reasonModal.id ? { ...w, status: 'rejected' } : w))
          setError(null)
          closeReasonModal()
        } else {
          console.error('Reject failed', res?.error)
          setError(res?.error || 'Failed to reject workshop')
        }
      } else if (reasonModal.mode === 'edit') {
        const res = await mod.requestEdit(reasonModal.id, reason)
        if (res?.success) {
          setWorkshops(ws => ws.map(w => w.id === reasonModal.id ? { ...w, editReason: reason, editRequestPending: true } : w))
          setExpanded(prev => { const s = new Set(prev); s.add(reasonModal.id); return s })
          setError(null)
          closeReasonModal()
        } else {
          console.error('Request edit failed', res?.error)
          const errorMsg = res?.error || 'Failed to request edit for workshop'
          // If error indicates pending edit requests, mark it in the workshop state
          if (errorMsg.includes('already has pending edit requests') || errorMsg.includes('Please wait for the professor')) {
            setWorkshops(ws => ws.map(w => w.id === reasonModal.id ? { ...w, editRequestPending: true } : w))
            closeReasonModal()
          }
          setError(errorMsg)
        }
      }
    } catch (err) {
      if (reasonModal.mode === 'reject') console.error('Error rejecting workshop', err)
      else console.error('Error requesting edit for workshop', err)
      setError(err?.message || 'Action failed')
    } finally {
      setLoading(false)
      setReasonModal(r => ({ ...r, submitting: false }))
    }
  }

  const toggleDetails = (id) => {
    setExpanded(prev => {
      const s = new Set(prev)
      if (s.has(id)) s.delete(id)
      else s.add(id)
      return s
    })
  }

  const handleFilterClick = (f) => setFilter(prev => prev === f ? 'all' : f)

  // Since filtering is now done server-side, we can just use workshops directly
  const filtered = workshops

  // Ensure current page is within bounds when filters or rowsPerPage change
  useEffect(() => {
    const totalForBounds = (serverTotal !== null && serverTotal !== undefined) ? serverTotal : workshops.length
    const maxPage = Math.max(0, Math.ceil(totalForBounds / rowsPerPage) - 1)
    if (page > maxPage) setPage(maxPage)
  }, [workshops.length, rowsPerPage, serverTotal, page])

  // Reset to first page when search or filter change
  // NOTE: do NOT depend on `workshops` here because updating workshops after a page fetch
  // should not reset the user's selected page. Only reset when search or filter inputs change.
  useEffect(() => {
    setPage(0)
  }, [searchQuery, filter])

  const isServerPaging = (serverTotal !== null && serverTotal !== undefined)
  const total = isServerPaging ? serverTotal : workshops.length
  const start = page * rowsPerPage
  const paginated = isServerPaging ? workshops : workshops.slice(start, start + rowsPerPage)
  const end = isServerPaging ? Math.min(start + workshops.length, total) : Math.min(start + rowsPerPage, total)
  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage))

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--bg-main)' }}>
      <Sidebar activeId={activeItem} onSelect={handleSidebarSelect} onSearch={setSearchQuery} />
      <main className="flex-1 relative z-10 p-6">
        <div className="max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold" style={{ color: 'var(--text-main)' }}>Workshop Requests</h1>
              {error && (
                <div className="text-sm text-red-400 ml-4">{error}</div>
              )}
              <div className="flex items-center gap-4">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search workshops..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-80 px-4 py-2 rounded-lg focus:outline-none focus:border-blue-500"
                    style={{ 
                      backgroundColor: 'var(--input-bg)', 
                      borderColor: 'var(--border-color)', 
                      color: 'var(--text-main)',
                      borderWidth: '1px'
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={() => handleFilterClick('all')} className={`px-3 py-1 rounded transition-colors`} style={{ backgroundColor: filter==='all' ? 'var(--glass-bg)' : 'transparent', color: filter==='all' ? 'var(--text-main)' : 'var(--text-muted)' }}>All</button>
              <button onClick={() => handleFilterClick('pending')} className={`px-3 py-1 rounded transition-colors`} style={{ backgroundColor: filter==='pending' ? 'var(--glass-bg)' : 'transparent', color: filter==='pending' ? 'var(--text-main)' : 'var(--text-muted)' }}>Pending</button>
              <button onClick={() => handleFilterClick('published')} className={`px-3 py-1 rounded transition-colors`} style={{ backgroundColor: filter==='published' ? 'var(--glass-bg)' : 'transparent', color: filter==='published' ? 'var(--text-main)' : 'var(--text-muted)' }}>Published</button>
              <button onClick={() => handleFilterClick('rejected')} className={`px-3 py-1 rounded transition-colors`} style={{ backgroundColor: filter==='rejected' ? 'var(--glass-bg)' : 'transparent', color: filter==='rejected' ? 'var(--text-main)' : 'var(--text-muted)' }}>Rejected</button>
            </div>

            <GlassCard className="p-6" style={{ backgroundColor: 'var(--glass-bg)', borderColor: 'var(--border-color)' }}>
              <div className="space-y-4">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b" style={{ borderColor: 'var(--border-color)' }}>
                        <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Workshop</th>
                        <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Location</th>
                        <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Faculty</th>
                        <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Professors</th>
                        <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Dates</th>
                        <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Capacity</th>
                        <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Status</th>
                        <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginated.map(w => (
                        <React.Fragment key={w.id}>
                          <tr className="border-b hover:bg-[var(--hover-bg)]" style={{ borderColor: 'var(--border-color)' }}>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white font-medium">{w.name.charAt(0)}</div>
                                <div>
                                  <div className="font-medium" style={{ color: 'var(--text-main)' }}>{w.name}</div>
                                  <div className="text-sm" style={{ color: 'var(--text-muted)' }}>{w.shortDescription}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4" style={{ color: 'var(--text-muted)' }}>{w.location}</td>
                            <td className="py-3 px-4" style={{ color: 'var(--text-muted)' }}>{w.faculty}</td>
                            <td className="py-3 px-4" style={{ color: 'var(--text-muted)' }}>{(w.professors||[]).join(', ')}</td>
                            <td className="py-3 px-4" style={{ color: 'var(--text-muted)' }}>{new Date(w.startDate).toLocaleString()} - {new Date(w.endDate).toLocaleString()}</td>
                            <td className="py-3 px-4" style={{ color: 'var(--text-muted)' }}>{w.capacity}</td>
                            <td className="py-3 px-4">
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                w.status === 'pending' ? 'bg-orange-900/50 text-orange-400 border border-orange-700/50' :
                                w.status === 'accepted' ? 'bg-blue-900/50 text-blue-400 border border-blue-700/50' :
                                w.status === 'published' ? 'bg-green-900/50 text-green-400 border border-green-700/50' :
                                w.status === 'rejected' ? 'bg-red-900/50 text-red-400 border border-red-700/50' :
                                w.status === 'edit_requested' ? 'bg-amber-900/50 text-amber-400 border border-amber-700/50' : 'bg-gray-900/50 text-gray-400 border border-gray-700/50'
                              }`}>
                                <div className={`w-2 h-2 rounded-full mr-1 ${
                                  w.status === 'pending' ? 'bg-orange-400' :
                                  w.status === 'accepted' ? 'bg-blue-400' :
                                  w.status === 'published' ? 'bg-green-400' :
                                  w.status === 'rejected' ? 'bg-red-400' :
                                  w.status === 'edit_requested' ? 'bg-amber-400' : 'bg-gray-400'
                                }`} />
                                {w.status === 'edit_requested' ? 'Edit Requested' : (w.status.charAt(0).toUpperCase() + w.status.slice(1))}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex flex-col gap-2">
                                <div className="flex items-center gap-2">
                                  {w.status === 'pending' && (
                                    <button disabled={loading || w.editRequestPending === true} onClick={() => handleAccept(w.id)} className={`px-3 py-1 text-white text-sm rounded transition-colors ${loading || w.editRequestPending === true ? 'bg-indigo-800 opacity-60 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'}`} title={w.editRequestPending === true ? 'Cannot accept while edit is requested' : ''}>Accept</button>
                                  )}
                                  {w.status === 'accepted' && (
                                    <button disabled={loading} onClick={() => handlePublish(w.id)} className={`px-3 py-1 text-white text-sm rounded transition-colors ${loading ? 'bg-green-800 opacity-60' : 'bg-green-600 hover:bg-green-700'}`}>Publish</button>
                                  )}
                                  {w.status === 'published' && (
                                    <button disabled className="px-3 py-1 bg-green-800 text-white text-sm rounded opacity-70">Published</button>
                                  )}
                                  {w.status !== 'published' && w.status !== 'rejected' && (
                                    <button disabled={loading} onClick={() => openRejectModal(w.id)} className={`px-3 py-1 text-white text-sm rounded transition-colors ${loading ? 'bg-red-800 opacity-60' : 'bg-red-600 hover:bg-red-700'}`}>Reject</button>
                                  )}
                                  <button disabled={loading} onClick={() => toggleDetails(w.id)} className={`px-2 py-1 text-white text-sm rounded transition-colors ${loading ? 'bg-gray-800 opacity-60' : 'bg-gray-700 hover:bg-gray-600'}`}>Details</button>
                                </div>

                                {(w.status === 'pending' || w.status === 'accepted' || w.status === 'edit_requested') && (
                                  <button 
                                    disabled={loading || w.status === 'edit_requested' || w.editRequestPending === true} 
                                    onClick={() => openEditRequestModal(w.id)} 
                                    className={`w-full px-4 py-2 text-white text-sm font-medium rounded transition-colors ${
                                      loading || w.status === 'edit_requested' || w.editRequestPending === true
                                        ? 'bg-yellow-800 opacity-60 cursor-not-allowed' 
                                        : 'bg-yellow-600 hover:bg-yellow-700'
                                    }`}
                                    title={w.status === 'edit_requested' || w.editRequestPending === true ? 'Waiting for professor to submit updates' : 'Request changes to this workshop'}
                                  >
                                    {w.status === 'edit_requested' || w.editRequestPending === true ? 'Edit Requested' : 'Request Edit'}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                          {expanded.has(w.id) && (
                            <tr className="bg-white/3" style={{ backgroundColor: 'var(--hover-bg)' }}>
                              <td colSpan={8} className="py-4 px-6" style={{ color: 'var(--text-main)' }}>
                                <div className="space-y-2">
                                  <div><strong>Full agenda:</strong> {w.fullAgenda}</div>
                                  <div><strong>Budget:</strong> ${w.requiredBudget} — <strong>Funding:</strong> {w.fundingSource}</div>
                                  <div><strong>Extra resources:</strong> {w.extraResources}</div>
                                  <div><strong>Registration deadline:</strong> {new Date(w.registrationDeadline).toLocaleString()}</div>
                                  {w.editReason && (
                                    <div><strong>Edit reason:</strong> {w.editReason}</div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                      {filtered.length === 0 && (
                        <tr>
                          <td colSpan={8} className="py-6 text-center" style={{ color: 'var(--text-muted)' }}>No workshops found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between pt-4">
                  <div className="text-sm text-gray-400">
                    {total === 0 ? 'No workshop requests' : `Showing ${total === 0 ? 0 : start + 1} - ${end} of ${total}`}
                  </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-400 mr-2">Rows per page:</span>
                      <select value={rowsPerPage} onChange={(e) => { setRowsPerPage(Number(e.target.value)); setPage(0) }} className="bg-transparent border border-gray-700 rounded px-2 py-1 text-white text-sm">
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                      </select>
                      <button title="Previous page" disabled={page === 0} onClick={() => setPage(p => Math.max(0, p - 1))} className={`p-1 ${page === 0 ? 'text-gray-700' : 'text-gray-400 hover:text-white'}`}>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                      </button>
                      <button title="Next page" disabled={page >= totalPages - 1} onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} className={`p-1 ${(page >= totalPages - 1) ? 'text-gray-700' : 'text-gray-400 hover:text-white'}`}>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </main>
      <ReasonModal
        open={reasonModal.open}
        mode={reasonModal.mode}
        reason={reasonModal.reason}
        onChange={(val) => setReasonModal(r => ({ ...r, reason: val, error: null }))}
        onClose={closeReasonModal}
        onSubmit={submitReasonModal}
        submitting={reasonModal.submitting}
        error={reasonModal.error}
      />
    </div>
  )
}

export default WorkshopRequests

/* Modal for entering reason */
// Keep component-local for now for simplicity; can be extracted if reused elsewhere
function ReasonModal({ open, mode, reason, onChange, onClose, onSubmit, submitting, error }) {
  if (!open) return null
  const title = mode === 'reject' ? 'Reject Workshop' : 'Request Edit'
  const description = mode === 'reject' ? 'Please provide a clear reason for rejection (min 10 characters).' : 'Describe the edits needed (min 10 characters).'
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="w-full max-w-lg border rounded-xl p-6" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }} onClick={e => e.stopPropagation()}>
        <h3 className="text-xl font-semibold mb-1">{title}</h3>
        <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>{description}</p>
        <div className="space-y-3">
          <label className="block text-xs uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Reason</label>
          <textarea value={reason} onChange={e=>onChange(e.target.value)} disabled={submitting} rows={4} className="w-full px-3 py-2 rounded outline-none text-sm" style={{ backgroundColor: 'var(--input-bg)', color: 'var(--text-main)' }} placeholder="Type at least 10 characters..." />
          {error && <div className="text-xs text-red-400">{error}</div>}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} disabled={submitting} className="px-4 py-2 rounded hover:opacity-80 disabled:opacity-40" style={{ backgroundColor: 'var(--glass-bg)', color: 'var(--text-main)' }}>Cancel</button>
            <button type="button" onClick={onSubmit} disabled={submitting} className="px-4 py-2 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 min-w-[140px] text-sm font-medium text-white">{submitting ? 'Submitting...' : 'Submit'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}

