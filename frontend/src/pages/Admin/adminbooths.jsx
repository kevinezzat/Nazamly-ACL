import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../../components/Admin/sidebarAdmin'
import FilterCards from '../../components/Admin/filterCards'
import GlassCard from '../../components/ui/GlassCard'
import { motion } from 'framer-motion'
import { getVendorApplications, updateVendorApplicationStatus } from '../../services/adminService'
import { getVendorDocumentsForReview } from '../../services/vendorDocumentsService'
import { FaDownload, FaEye } from 'react-icons/fa'
import { toast } from 'react-hot-toast'

const AdminBooths = () => {
  const navigate = useNavigate()
  const [activeItem, setActiveItem] = useState('booths')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [boothRequests, setBoothRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [counts, setCounts] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 })

  const fetchBoothRequests = async () => {
    try {
      setLoading(true)
      setError('')
      const statusParam = ['pending', 'approved', 'rejected'].includes(activeFilter) ? activeFilter : undefined
      const response = await getVendorApplications({ page, limit, type: 'platform', status: statusParam })
      if (!response.success) {
        setError(response.error || 'Failed to fetch booth requests')
        setBoothRequests([])
        return
      }

      const apps = response.data || []
      const transformed = apps.map(app => ({
        id: app._id,
        vendor: app.vendor?.CompanyName || 'Unknown Company',
        email: app.vendor?.email || 'No email',
        event: app.event?.name || app.eventId?.name || 'Platform Booth',
        boothSize: app.boothSize || 'Not specified',
        duration: app.setupDuration ? `${app.setupDuration} Weeks` : 'Not specified',
        status: app.status,
        vendorId: app.vendor?._id,
        role: app.status === 'pending' ? 'staff' : app.status === 'approved' ? 'ta' : app.status === 'rejected' ? 'professor' : 'staff',
        createdAt: app.submittedAt || app.createdAt,
        applicationId: app._id,
        hasDocuments: app.hasDocuments || false
      }))

      setBoothRequests(transformed)
      const pg = response.pagination || {}
      setTotal(pg.total || 0)
      setPages(pg.pages || 1)
      setPage(pg.page || page)
      setLimit(pg.limit || limit)
      // Update overall counts (cumulative across all pages)
      await fetchCounts()
    } catch (err) {
      console.error('Error fetching booth requests:', err)
      setError('Failed to fetch booth requests')
      setBoothRequests([])
    } finally {
      setLoading(false)
    }
  }

  // Fetch cumulative counts for all statuses using minimal requests
  const fetchCounts = async () => {
    try {
      const [allRes, pendingRes, approvedRes, rejectedRes] = await Promise.all([
        getVendorApplications({ page: 1, limit: 1, type: 'platform' }),
        getVendorApplications({ page: 1, limit: 1, type: 'platform', status: 'pending' }),
        getVendorApplications({ page: 1, limit: 1, type: 'platform', status: 'approved' }),
        getVendorApplications({ page: 1, limit: 1, type: 'platform', status: 'rejected' })
      ])
      setCounts({
        total: allRes?.pagination?.total || 0,
        pending: pendingRes?.pagination?.total || 0,
        approved: approvedRes?.pagination?.total || 0,
        rejected: rejectedRes?.pagination?.total || 0
      })
    } catch (e) {
      // Non-blocking; keep existing counts if failure
      console.debug('Failed to fetch cumulative counts', e)
    }
  }

  useEffect(() => {
    fetchBoothRequests()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, activeFilter])

  const handleSidebarSelect = (item) => {
    if (item.id === 'users') return navigate('/admin')
    if (item.id === 'events') return navigate('/admin/events')
    if (item.id === 'reports-attendees') return navigate('/admin/reports')
    if (item.id === 'reports-sales') return navigate('/admin/sales-report')
    if (item.id === 'bazaar') return navigate('/admin/bazaars')
    setActiveItem(item.id)
  }

  const handleFilterClick = (filterType) => {
    setActiveFilter(prev => (prev === filterType ? 'all' : filterType))
    setPage(1)
  }

  const handleApproveRequest = async (requestId) => {
    try {
      setUpdating(true)
      const response = await updateVendorApplicationStatus(requestId, 'approved')
      if (response.success) {
        toast.success('Booth request approved successfully!')
        await fetchBoothRequests()
      } else {
        toast.error(response.error || 'Failed to approve booth request')
      }
    } catch (error) {
      console.error('Error approving booth request:', error)
      toast.error('Failed to approve booth request')
    } finally {
      setUpdating(false)
    }
  }

  const handleRejectRequest = async (requestId) => {
    try {
      setUpdating(true)
      const response = await updateVendorApplicationStatus(requestId, 'rejected')
      if (response.success) {
        toast.success('Booth request rejected successfully!')
        await fetchBoothRequests()
      } else {
        toast.error(response.error || 'Failed to reject booth request')
      }
    } catch (error) {
      console.error('Error rejecting booth request:', error)
      toast.error('Failed to reject booth request')
    } finally {
      setUpdating(false)
    }
  }

  const handleViewDocuments = async (vendorId) => {
    if (!vendorId) {
      toast.error('Vendor ID missing for this row')
      return
    }
    try {
      toast.loading('Fetching documents...', { id: `view-${vendorId}` })
      const res = await getVendorDocumentsForReview(vendorId)
      if (!res || !res.success) {
        toast.error(res?.error || 'Failed to fetch documents', { id: `view-${vendorId}` })
        return
      }
      const docs = res.data || {}
      const entries = Object.entries(docs)
        .filter(([, url]) => {
          if (!url) return false
          const urlString = typeof url === 'string' ? url : url?.url
          return urlString && urlString.trim() !== ''
        })
        .map(([key, url]) => {
          const urlString = typeof url === 'string' ? url : url?.url
          return [key, urlString]
        })
      
      if (entries.length === 0) {
        toast.error('No documents uploaded', { id: `view-${vendorId}` })
        return
      }
      
      // Open first document immediately (user gesture), rest with delays
      if (entries.length > 0) {
        window.open(entries[0][1], '_blank', 'noopener,noreferrer')
      }
      
      // Open remaining documents with delays
      for (let i = 1; i < entries.length; i++) {
        setTimeout(() => {
          window.open(entries[i][1], '_blank', 'noopener,noreferrer')
        }, i * 500) // 500ms delay between each tab
      }
      
      toast.success(`Opening ${entries.length} document(s) in new tabs`, { id: `view-${vendorId}` })
    } catch (e) {
      console.error('Error viewing documents', e)
      toast.error('Error viewing documents', { id: `view-${vendorId}` })
    }
  }

  const handleDownloadDocuments = async (vendorId, vendorName) => {
    if (!vendorId) {
      toast.error('Vendor ID missing for this row')
      return
    }
    try {
      toast.loading('Fetching documents...', { id: `docs-${vendorId}` })
      const res = await getVendorDocumentsForReview(vendorId)
      if (!res || !res.success) {
        toast.error(res?.error || 'Failed to fetch documents', { id: `docs-${vendorId}` })
        return
      }
      const docs = res.data || {}
      const entries = Object.entries(docs)
        .filter(([, url]) => {
          if (!url) return false
          const urlString = typeof url === 'string' ? url : url?.url
          return urlString && urlString.trim() !== ''
        })
        .map(([key, url]) => {
          const urlString = typeof url === 'string' ? url : url?.url
          return [key, urlString]
        })
      if (entries.length === 0) {
        toast.error('No documents uploaded', { id: `docs-${vendorId}` })
        return
      }

      let downloadedCount = 0
      let skippedCount = 0
      for (const [key, url] of entries) {
        try {
          const response = await fetch(url, { mode: 'cors', credentials: 'omit' })
          if (!response.ok) {
            skippedCount++
            continue
          }
          const blob = await response.blob()
          if (!blob || blob.size < 100) {
            skippedCount++
            continue
          }
          const getExtension = () => {
            const contentType = response.headers.get('content-type')
            if (contentType) {
              if (contentType.includes('pdf')) return 'pdf'
              if (contentType.includes('png')) return 'png'
              if (contentType.includes('jpeg') || contentType.includes('jpg')) return 'jpg'
              if (contentType.includes('webp')) return 'webp'
              if (contentType.includes('gif')) return 'gif'
              if (contentType.includes('svg')) return 'svg'
            }
            try {
              const path = url.split('?')[0]
              const ext = path.split('.').pop().toLowerCase()
              if (ext && ext.length <= 5 && ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) return ext
            } catch {
              // ignore error
            }
            if (key.toLowerCase().includes('tax') || key.toLowerCase().includes('card')) return 'pdf'
            return 'jpg'
          }
          const fileExt = getExtension()
          const blobUrl = window.URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = blobUrl
          a.download = `${vendorName || 'vendor'}-${key}.${fileExt}`
          a.style.display = 'none'
          document.body.appendChild(a)
          a.click()
          document.body.removeChild(a)
          setTimeout(() => window.URL.revokeObjectURL(blobUrl), 100)
          downloadedCount++
        } catch {
          skippedCount++
        }
      }
      if (downloadedCount > 0) {
        const msg = skippedCount > 0 ? `Downloaded ${downloadedCount} document(s). ${skippedCount} skipped.` : `Downloaded ${downloadedCount} document(s)`
        toast.success(msg, { id: `docs-${vendorId}` })
      } else {
        toast.error('No valid documents to download', { id: `docs-${vendorId}` })
      }
    } catch (error) {
      console.error('Download error:', error)
      toast.error('Error downloading documents', { id: `docs-${vendorId}` })
    }
  }

  const filteredBoothRequests = boothRequests.filter(request => {
    const q = searchQuery.trim().toLowerCase()
    const searchMatch = q === '' || request.vendor.toLowerCase().includes(q) || request.event.toLowerCase().includes(q) || request.boothSize.toLowerCase().includes(q)
    let statusMatch = true
    if (activeFilter === 'new') {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      statusMatch = new Date(request.createdAt) > thirtyDaysAgo
    } else if (activeFilter === 'pending') statusMatch = request.status === 'pending'
    else if (activeFilter === 'approved') statusMatch = request.status === 'approved'
    else if (activeFilter === 'rejected') statusMatch = request.status === 'rejected'
    return searchMatch && statusMatch
  })

  return (
    <div className="min-h-screen flex transition-colors duration-300" style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-main)' }}>
      <Sidebar activeId={activeItem} onSelect={handleSidebarSelect} onSearch={setSearchQuery} />

      <main className="flex-1 relative z-10 p-6">
        <div className="max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold" style={{ color: 'var(--text-main)' }}>Booth Vendor Requests</h1>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search vendors..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-80 px-4 py-2 rounded-lg focus:outline-none border"
                    style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                  />
                  <svg className="absolute right-3 top-2.5 w-5 h-5 opacity-60" style={{ color: 'var(--text-muted)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
              </div>
            </div>

            <FilterCards 
              users={boothRequests}
              activeFilter={activeFilter}
              onFilterClick={handleFilterClick}
              labels={{ first: 'Total Requests', second: 'New Requests', third: 'Pending', fourth: 'Approved', fifth: 'Rejected' }}
              filterTypes={{ third: 'pending', fourth: 'approved', fifth: 'rejected' }}
              counts={{ total: counts.total, staff: counts.pending, ta: counts.approved, professor: counts.rejected }}
            />

            {error && (<div className="border rounded-lg p-4 mb-6" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.5)', color: '#ef4444' }}>{error}</div>)}

            <GlassCard className="p-6 border" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-semibold" style={{ color: 'var(--text-main)' }}>
                      {activeFilter === 'all' ? 'All Booth Requests' : activeFilter === 'new' ? 'New Booth Requests (Last 30 Days)' : activeFilter === 'pending' ? 'Pending Booth Requests' : activeFilter === 'approved' ? 'Approved Booth Requests' : activeFilter === 'rejected' ? 'Rejected Booth Requests' : 'All Booth Requests'}
                    </h2>
                    {activeFilter !== 'all' && (
                      <button onClick={() => { setActiveFilter('all'); setPage(1) }} className="text-sm mt-1 hover:underline" style={{ color: '#4F4CEE' }}>Clear filter</button>
                    )}
                  </div>
                  <span className="text-sm" style={{ color: 'var(--text-muted)' }}>{filteredBoothRequests.length} of {boothRequests.length}</span>
                </div>

                <div className="overflow-x-auto">
                  {loading ? (
                    <div className="text-center py-8"><div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: 'var(--text-main)' }}></div><p className="mt-2" style={{ color: 'var(--text-muted)' }}>Loading booth requests...</p></div>
                  ) : (
                    <table className="w-full">
                      <thead>
                        <tr className="border-b" style={{ borderColor: 'var(--border-color)' }}>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Vendor</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Event</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Booth Size</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Duration</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Status</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Actions</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Documents</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredBoothRequests.length === 0 ? (
                          <tr><td colSpan="7" className="py-8 text-center" style={{ color: 'var(--text-muted)' }}>No booth requests found</td></tr>
                        ) : (
                          filteredBoothRequests.map((request) => (
                            <tr key={request.id} className="border-b transition-colors" style={{ borderColor: 'var(--border-color)' }}>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white font-medium">{String(request.vendor).charAt(0)}</div>
                                  <div>
                                    <div className="font-medium" style={{ color: 'var(--text-main)' }}>{request.vendor}</div>
                                    <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>{request.email}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4" style={{ color: 'var(--text-secondary)' }}>{request.event}</td>
                              <td className="py-3 px-4" style={{ color: 'var(--text-secondary)' }}>{request.boothSize}</td>
                              <td className="py-3 px-4" style={{ color: 'var(--text-secondary)' }}>{request.duration}</td>
                              <td className="py-3 px-4">
                                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${request.status === 'pending' ? 'bg-orange-900/50 text-orange-400 border border-orange-700/50' : request.status === 'approved' ? 'bg-green-900/50 text-green-400 border border-green-700/50' : request.status === 'rejected' ? 'bg-red-900/50 text-red-400 border border-red-700/50' : 'bg-gray-900/50 text-gray-400 border border-gray-700/50'}`}>
                                  <div className={`w-2 h-2 rounded-full mr-1 ${request.status === 'pending' ? 'bg-orange-400' : request.status === 'approved' ? 'bg-green-400' : request.status === 'rejected' ? 'bg-red-400' : 'bg-gray-400'}`}></div>
                                  {String(request.status).charAt(0).toUpperCase() + String(request.status).slice(1)}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                {request.status === 'pending' ? (
                                  <div className="flex items-center gap-2">
                                    <button onClick={() => handleApproveRequest(request.applicationId)} disabled={updating} className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed">{updating ? 'Processing...' : 'Approve'}</button>
                                    <button onClick={() => handleRejectRequest(request.applicationId)} disabled={updating} className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed">{updating ? 'Processing...' : 'Reject'}</button>
                                  </div>
                                ) : (
                                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>No actions</span>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2 justify-center">
                                  <button
                                    onClick={() => handleViewDocuments(request.vendorId)}
                                    disabled={!request.hasDocuments}
                                    aria-label={request.hasDocuments ? "View documents" : "No documents uploaded"}
                                    title={request.hasDocuments ? "View documents" : "No documents uploaded"}
                                    className={`p-2 text-white text-sm rounded transition-colors flex items-center justify-center ${
                                      request.hasDocuments 
                                        ? 'bg-blue-600 hover:bg-blue-700 cursor-pointer' 
                                        : 'bg-gray-500 cursor-not-allowed opacity-50'
                                    }`}
                                  >
                                    <FaEye />
                                  </button>
                                  <button
                                    onClick={() => handleDownloadDocuments(request.vendorId, request.vendor)}
                                    disabled={!request.hasDocuments}
                                    aria-label={request.hasDocuments ? "Download documents" : "No documents uploaded"}
                                    title={request.hasDocuments ? "Download documents" : "No documents uploaded"}
                                    className={`p-2 text-white text-sm rounded transition-colors flex items-center justify-center ${
                                      request.hasDocuments 
                                        ? 'bg-indigo-600 hover:bg-indigo-700 cursor-pointer' 
                                        : 'bg-gray-500 cursor-not-allowed opacity-50'
                                    }`}
                                  >
                                    <FaDownload />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4">
                  <div className="text-sm" style={{ color: 'var(--text-muted)' }}>Page {page} of {pages} • Total: {total}</div>
                  <div className="flex items-center gap-2">
                    <label className="text-sm mr-2" style={{ color: 'var(--text-muted)' }}>Page size:</label>
                    <select
                      value={limit}
                      onChange={(e) => { setLimit(Number(e.target.value)); setPage(1) }}
                      className="px-2 py-1 border rounded"
                      style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                    >
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                    </select>
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1 || loading} className="px-3 py-1 bg-gray-600 text-white text-sm rounded disabled:opacity-50">Prev</button>
                    <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page >= pages || loading} className="px-3 py-1 bg-gray-600 text-white text-sm rounded disabled:opacity-50">Next</button>
                    <button onClick={fetchBoothRequests} className="ml-2 px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors">Refresh</button>
                  </div>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </main>
    </div>
  )
}

export default AdminBooths
            {/* Show error message if API fails */}
