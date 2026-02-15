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

const AdminBazaars = () => {
  const navigate = useNavigate()
  const [activeItem, setActiveItem] = useState('bazaar')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [counts, setCounts] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 })

  // Fetch vendor applications from API
  useEffect(() => {
    fetchApplications()
  }, [page, limit, activeFilter])

  const fetchApplications = async () => {
    setLoading(true)
    setError('')
    try {
      const statusParam = ['pending', 'approved', 'rejected'].includes(activeFilter) ? activeFilter : undefined
      const result = await getVendorApplications({
        page,
        limit,
        type: 'bazaar',
        status: statusParam
      })
      if (result.success) {
        const bazaarApplications = result.data || []
        const transformedApplications = bazaarApplications.map(app => ({
          id: app._id,
          vendor: app.vendor?.CompanyName || app.vendor?.firstName + ' ' + app.vendor?.lastName || 'Unknown Vendor',
          email: app.vendor?.email || 'N/A',
          bazaar: app.event?.name || app.eventId?.name || 'Platform Bazaar',
          requestDate: new Date(app.submittedAt).toISOString().split('T')[0],
          products: app.boothSize ? `Booth Size: ${app.boothSize}` : 'Standard Bazaar Space',
          status: app.status,
          vendorId: app.vendor?._id,
          hasDocuments: app.hasDocuments || false,
          // Map status to role values that FilterCards expects
          role: app.status === 'pending' ? 'staff' : 
                app.status === 'approved' ? 'ta' : 
                app.status === 'rejected' ? 'professor' : 'staff',
          createdAt: app.submittedAt,
          originalData: app // Keep original data for reference
        }))
        setApplications(transformedApplications)
        const pg = result.pagination || {}
        setTotal(pg.total || 0)
        setPages(pg.pages || 1)
        setPage(pg.page || page)
        setLimit(pg.limit || limit)
        // Update cumulative counts regardless of current filter/page
        await fetchCounts()
        
        // Debug: Log the transformed data to verify role mapping
        console.log('Transformed bazaar applications:', transformedApplications.length, 'bazaar applications out of', result.data.length, 'total applications')
        console.log('Status breakdown:', {
          pending: transformedApplications.filter(app => app.status === 'pending').length,
          approved: transformedApplications.filter(app => app.status === 'approved').length,
          rejected: transformedApplications.filter(app => app.status === 'rejected').length
        })
        console.log('Role breakdown (for FilterCards):', {
          staff: transformedApplications.filter(app => app.role === 'staff').length,
          ta: transformedApplications.filter(app => app.role === 'ta').length,
          professor: transformedApplications.filter(app => app.role === 'professor').length
        })
      } else {
        setError(result.error || 'Failed to fetch vendor applications')
      }
    } catch (error) {
      console.error('Error fetching applications:', error)
      setError('Failed to fetch vendor applications')
    } finally {
      setLoading(false)
    }
  }

  // Fetch cumulative totals across all pages by status
  const fetchCounts = async () => {
    try {
      const [allRes, pendingRes, approvedRes, rejectedRes] = await Promise.all([
        getVendorApplications({ page: 1, limit: 1, type: 'bazaar' }),
        getVendorApplications({ page: 1, limit: 1, type: 'bazaar', status: 'pending' }),
        getVendorApplications({ page: 1, limit: 1, type: 'bazaar', status: 'approved' }),
        getVendorApplications({ page: 1, limit: 1, type: 'bazaar', status: 'rejected' })
      ])
      setCounts({
        total: allRes?.pagination?.total || 0,
        pending: pendingRes?.pagination?.total || 0,
        approved: approvedRes?.pagination?.total || 0,
        rejected: rejectedRes?.pagination?.total || 0
      })
    } catch (e) {
      console.debug('AdminBazaars: failed to fetch cumulative counts', e)
    }
  }

  const handleSidebarSelect = (item) => {
    console.log('Selected item:', item)
    
    // Handle navigation for specific items
    if (item.id === 'users') {
      navigate('/admin')
      return
    }
    if (item.id === 'events') {
      navigate('/admin/events')
      return
    }
    if (item.id === 'reports-attendees') {
      navigate('/admin/reports')
      return
    }
    if (item.id === 'reports-sales') {
      navigate('/admin/sales-report')
      return
    }
    
    if (item.id === 'booths') {
      navigate('/admin/booths')
      return
    }
    
    setActiveItem(item.id)
  }

  const handleSearch = (query) => {
    setSearchQuery(query)
    console.log('Search query:', query)
  }

  const handleFilterClick = (filterType) => {
    // Map FilterCards filter types to our status types
    const filterMap = {
      'staff': 'pending',
      'ta': 'approved', 
      'professor': 'rejected',
      'all': 'all',
      'new': 'new'
    }
    
    const mappedFilter = filterMap[filterType] || filterType
    setActiveFilter(prev => (prev === mappedFilter ? 'all' : mappedFilter))
    setPage(1)
  }

  const handleApproveRequest = async (requestId) => {
    try {
      const result = await updateVendorApplicationStatus(requestId, 'approved')
      if (result.success) {
        toast.success('Application approved successfully!')
        await fetchApplications() // Refresh data
      } else {
        toast.error(result.error || 'Failed to approve application')
      }
    } catch (error) {
      console.error('Error approving application:', error)
      toast.error('Failed to approve application')
    }
  }

  const handleRejectRequest = async (requestId) => {
    try {
      const result = await updateVendorApplicationStatus(requestId, 'rejected')
      if (result.success) {
        toast.success('Application rejected successfully!')
        await fetchApplications() // Refresh data
      } else {
        toast.error(result.error || 'Failed to reject application')
      }
    } catch (error) {
      console.error('Error rejecting application:', error)
      toast.error('Failed to reject application')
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

      // Open first document immediately (user gesture), rest spaced out
      window.open(entries[0][1], '_blank', 'noopener,noreferrer')
      for (let i = 1; i < entries.length; i++) {
        setTimeout(() => {
          window.open(entries[i][1], '_blank', 'noopener,noreferrer')
        }, i * 500)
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
          // Handle both string URLs and object URLs (e.g., {url: 'http://...'})
          const urlString = typeof url === 'string' ? url : url?.url
          return urlString && urlString.trim() !== ''
        })
        .map(([key, url]) => {
          // Normalize to always have a string URL
          const urlString = typeof url === 'string' ? url : url?.url
          return [key, urlString]
        })
      if (entries.length === 0) {
        toast.error('No documents uploaded', { id: `docs-${vendorId}` })
        return
      }
      
      // Download each document by fetching as blob first
      let downloadedCount = 0
      let skippedCount = 0
      
      console.log('Starting document download for vendor:', vendorId)
      console.log('Documents to download:', entries)
      
      for (const [key, url] of entries) {
        try {
          console.log(`Fetching ${key} from:`, url)
          
          // Fetch the file as a blob with no-cors mode if needed
          const response = await fetch(url, {
            mode: 'cors',
            credentials: 'omit'
          })
          
          console.log(`Response for ${key}:`, {
            status: response.status,
            statusText: response.statusText,
            headers: Object.fromEntries(response.headers.entries())
          })
          
          if (!response.ok) {
            console.error(`Failed to fetch ${key}:`, response.status, response.statusText)
            skippedCount++
            continue
          }
          
          const blob = await response.blob()
          console.log(`Blob for ${key}:`, { size: blob.size, type: blob.type })
          
          // Skip if blob is empty or too small (less than 100 bytes likely means no real content)
          if (!blob || blob.size < 100) {
            console.warn(`Skipping ${key}: file is empty or too small (${blob?.size || 0} bytes)`)
            skippedCount++
            continue
          }
          
          // Determine file extension from content-type header or URL
          const getExtension = () => {
            // Try to get from content-type header
            const contentType = response.headers.get('content-type')
            if (contentType) {
              if (contentType.includes('pdf')) return 'pdf'
              if (contentType.includes('png')) return 'png'
              if (contentType.includes('jpeg') || contentType.includes('jpg')) return 'jpg'
              if (contentType.includes('webp')) return 'webp'
              if (contentType.includes('gif')) return 'gif'
              if (contentType.includes('svg')) return 'svg'
            }
            
            // Fallback to URL extension
            try {
              const path = url.split('?')[0]
              const ext = path.split('.').pop().toLowerCase()
              if (ext && ext.length <= 5 && ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) {
                return ext
              }
            } catch {}
            
            // Default based on document type
            if (key.toLowerCase().includes('tax') || key.toLowerCase().includes('card')) return 'pdf'
            return 'jpg'
          }
          
          const fileExt = getExtension()
          
          // Create object URL and download
          const blobUrl = window.URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = blobUrl
          a.download = `${vendorName || 'vendor'}-${key}.${fileExt}`
          a.style.display = 'none'
          document.body.appendChild(a)
          a.click()
          document.body.removeChild(a)
          
          // Clean up object URL after a short delay
          setTimeout(() => window.URL.revokeObjectURL(blobUrl), 100)
          downloadedCount++
        } catch (e) {
          console.error('Download failed for', key, e)
          skippedCount++
        }
      }
      
      if (downloadedCount > 0) {
        const msg = skippedCount > 0 
          ? `Downloaded ${downloadedCount} document(s). ${skippedCount} skipped (empty or invalid).`
          : `Downloaded ${downloadedCount} document(s)`
        toast.success(msg, { id: `docs-${vendorId}` })
      } else {
        toast.error('No valid documents to download', { id: `docs-${vendorId}` })
      }
    } catch (e) {
      console.error('Error downloading documents', e)
      toast.error('Error downloading documents', { id: `docs-${vendorId}` })
    }
  }

  // Filter applications based on search query and active filter
  const filteredApplications = applications.filter(request => {
    const searchMatch = searchQuery === '' || 
      request.vendor.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.bazaar.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.products.toLowerCase().includes(searchQuery.toLowerCase())
    
    let statusMatch = false
    if (activeFilter === 'all') {
      statusMatch = true
    } else if (activeFilter === 'new') {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      statusMatch = new Date(request.createdAt) > thirtyDaysAgo
    } else if (activeFilter === 'pending') {
      statusMatch = request.status === 'pending'
    } else if (activeFilter === 'approved') {
      statusMatch = request.status === 'approved'
    } else if (activeFilter === 'rejected') {
      statusMatch = request.status === 'rejected'
    }
    
    return searchMatch && statusMatch
  })

  return (
    <div className="min-h-screen flex transition-colors duration-300" style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-main)' }}>
      {/* Sidebar */}
      <Sidebar 
        activeId={activeItem}
        onSelect={handleSidebarSelect}
        onSearch={handleSearch}
      />
      
      {/* Main content area */}
      <main className="flex-1 relative z-10 p-6">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold" style={{ color: 'var(--text-main)' }}>Bazaar Vendor Requests</h1>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search vendors..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-80 px-4 py-2 rounded-lg focus:outline-none border"
                    style={{
                      backgroundColor: 'var(--input-bg)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-main)'
                    }}
                  />
                  <svg className="absolute right-3 top-2.5 w-5 h-5 opacity-60" style={{ color: 'var(--text-muted)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Statistics Cards */}
            <FilterCards 
              users={applications}
              activeFilter={(() => {
                // Map our status filters back to FilterCards filter types
                const reverseFilterMap = {
                  'pending': 'staff',
                  'approved': 'ta',
                  'rejected': 'professor',
                  'all': 'all',
                  'new': 'new'
                }
                return reverseFilterMap[activeFilter] || activeFilter
              })()}
              onFilterClick={handleFilterClick}
              labels={{
                first: 'Total Applications',
                second: 'New Applications',
                third: 'Pending',
                fourth: 'Approved',
                fifth: 'Rejected'
              }}
              counts={{ total: counts.total, staff: counts.pending, ta: counts.approved, professor: counts.rejected }}
            />

            {/* Show error message if API fails */}
            {error && (
              <div className="border rounded-lg p-4 mb-6" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.5)', color: '#ef4444' }}>
                {error}
              </div>
            )}

            {/* Vendor Requests Table */}
            <GlassCard className="p-6 border" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-semibold" style={{ color: 'var(--text-main)' }}>
                      {activeFilter === 'all' ? 'All Bazaar Applications' : 
                       activeFilter === 'new' ? 'New Bazaar Applications (Last 30 Days)' :
                       activeFilter === 'pending' ? 'Pending Bazaar Applications' :
                       activeFilter === 'approved' ? 'Approved Bazaar Applications' :
                       activeFilter === 'rejected' ? 'Rejected Bazaar Applications' : 
                       'All Bazaar Applications'}
                    </h2>
                    {activeFilter !== 'all' && (
                      <button 
                        onClick={() => setActiveFilter('all')}
                        className="text-sm mt-1 hover:underline"
                        style={{ color: '#4F4CEE' }}
                      >
                        Clear filter
                      </button>
                    )}
                  </div>
                  <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    {filteredApplications.length} of {applications.length}
                  </span>
                </div>
                
                <div className="overflow-x-auto">
                  {loading ? (
                    <div className="text-center py-8">
                      <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: 'var(--text-main)' }}></div>
                      <p className="mt-2" style={{ color: 'var(--text-muted)' }}>Loading applications...</p>
                    </div>
                  ) : (
                    <table className="w-full">
                      <thead>
                        <tr className="border-b" style={{ borderColor: 'var(--border-color)' }}>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Vendor</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Bazaar Event</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Requested Date</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Details</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Status</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Actions</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Documents</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredApplications.length === 0 ? (
                          <tr>
                            <td colSpan="7" className="py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                              No applications found
                            </td>
                          </tr>
                        ) : (
                          filteredApplications.map((request) => (
                            <tr key={request.id} className="border-b transition-colors" style={{ borderColor: 'var(--border-color)' }}>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center text-white font-medium">
                                    {String(request.vendor).charAt(0)}
                                  </div>
                                  <div>
                                    <div className="font-medium" style={{ color: 'var(--text-main)' }}>{request.vendor}</div>
                                    <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>{request.email}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4" style={{ color: 'var(--text-secondary)' }}>{request.bazaar}</td>
                              <td className="py-3 px-4" style={{ color: 'var(--text-secondary)' }}>{request.requestDate}</td>
                              <td className="py-3 px-4" style={{ color: 'var(--text-secondary)' }}>{request.products}</td>
                              <td className="py-3 px-4">
                                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                  request.status === 'pending' ? 'bg-orange-900/50 text-orange-400 border border-orange-700/50' :
                                  request.status === 'approved' ? 'bg-green-900/50 text-green-400 border border-green-700/50' :
                                  request.status === 'rejected' ? 'bg-red-900/50 text-red-400 border border-red-700/50' :
                                  'bg-gray-900/50 text-gray-400 border border-gray-700/50'
                                }`}>
                                  <div className={`w-2 h-2 rounded-full mr-1 ${
                                    request.status === 'pending' ? 'bg-orange-400' :
                                    request.status === 'approved' ? 'bg-green-400' :
                                    request.status === 'rejected' ? 'bg-red-400' : 'bg-gray-400'
                                  }`}></div>
                                  {String(request.status).charAt(0).toUpperCase() + String(request.status).slice(1)}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                {request.status === 'pending' ? (
                                  <div className="flex items-center gap-2">
                                    <button 
                                      onClick={() => handleApproveRequest(request.id)}
                                      className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors"
                                    >
                                      Approve
                                    </button>
                                    <button 
                                      onClick={() => handleRejectRequest(request.id)}
                                      className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors"
                                    >
                                      Reject
                                    </button>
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

                {/* Pagination */}
                <div className="flex items-center justify-between pt-4">
                  <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    Page {page} of {pages} • Total: {total}
                  </div>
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
                    <button 
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page <= 1 || loading}
                      className="px-3 py-1 bg-gray-600 text-white text-sm rounded disabled:opacity-50"
                    >
                      Prev
                    </button>
                    <button 
                      onClick={() => setPage(p => Math.min(pages, p + 1))}
                      disabled={page >= pages || loading}
                      className="px-3 py-1 bg-gray-600 text-white text-sm rounded disabled:opacity-50"
                    >
                      Next
                    </button>
                    <button 
                      onClick={fetchApplications}
                      className="ml-2 px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                    >
                      Refresh
                    </button>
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

export default AdminBazaars
