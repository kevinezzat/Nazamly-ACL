import React, { useState, useEffect } from 'react'
import { Sidebar } from '../../components/EventsOffice'
import { motion } from 'framer-motion'
import GlassCard from '../../components/ui/GlassCard'
import { UserGroupIcon, CalendarIcon, ClockIcon, CheckCircleIcon, XCircleIcon, ArrowDownTrayIcon, TrashIcon } from '@heroicons/react/24/outline'
import { getUsheringForms, toggleUsheringSignup, getUsheringApplications, deleteUsheringForm } from '../../services/usheringService'
import * as XLSX from 'xlsx'

const EOUshers = () => {
  const [activeItem, setActiveItem] = useState('ushers')
  const [usheringForms, setUsheringForms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({
    status: 'all',
    upcoming: false
  })
  const [totalStats, setTotalStats] = useState({
    totalForms: 0,
    totalApplications: 0,
    openForms: 0
  })

  useEffect(() => {
    fetchUsheringForms()
  }, [filters])

  useEffect(() => {
    // Fetch all forms for statistics (without filters)
    fetchTotalStats()
  }, [])

  const fetchUsheringForms = async () => {
    try {
      setLoading(true)
      setError('')
      
      const queryParams = {}
      if (filters.status !== 'all') {
        queryParams.status = filters.status
      }
      if (filters.upcoming) {
        queryParams.upcoming = true
      }

      console.log('Fetching ushering forms with params:', queryParams)
      const response = await getUsheringForms(queryParams)
      console.log('Ushering forms response:', response)
      
      if (response.success) {
        console.log('Forms data:', response.data)
        setUsheringForms(response.data || [])
      } else {
        console.error('Failed to fetch forms:', response.message, response.error)
        setError(response.message || response.error || 'Failed to fetch ushering forms')
      }
    } catch (err) {
      console.error('Error fetching ushering forms:', err)
      setError(err.message || 'Failed to load ushering forms')
    } finally {
      setLoading(false)
    }
  }

  const fetchTotalStats = async () => {
    try {
      // Fetch all forms without any filters for cumulative statistics
      const response = await getUsheringForms({})
      
      if (response.success && response.data) {
        const allForms = response.data
        const stats = {
          totalForms: allForms.length,
          totalApplications: allForms.reduce((sum, form) => sum + (form.totalApplications || 0), 0),
          openForms: allForms.filter(f => f.isSignupOpen && new Date(f.signupDeadline) >= new Date()).length
        }
        setTotalStats(stats)
      }
    } catch (err) {
      console.error('Error fetching total stats:', err)
    }
  }

  const handleSidebarSelect = (item) => {
    setActiveItem(item.id)
  }

  const handleSearch = (query) => {
    console.log('Search query:', query)
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusBadge = (isSignupOpen, signupDeadline) => {
    const isPastDeadline = new Date(signupDeadline) < new Date()
    
    if (isPastDeadline) {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-gray-500/20 text-gray-300">
          <XCircleIcon className="w-4 h-4" />
          Closed (Deadline Passed)
        </span>
      )
    }
    
    if (isSignupOpen) {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-500">
          <CheckCircleIcon className="w-4 h-4" />
          Open
        </span>
      )
    }
    
    return (
      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-red-500/20 text-red-300">
        <XCircleIcon className="w-4 h-4" />
        Closed
      </span>
    )
  }

  const handleStatusChange = async (formId, newStatus) => {
    try {
      const isSignupOpen = newStatus === 'open'
      const response = await toggleUsheringSignup(formId, isSignupOpen)
      
      if (response.success) {
        // Update the local state
        setUsheringForms(prevForms => 
          prevForms.map(form => 
            form._id === formId 
              ? { ...form, isSignupOpen } 
              : form
          )
        )
        // Refresh total stats
        fetchTotalStats()
      } else {
        setError(response.message || 'Failed to update status')
        setTimeout(() => setError(''), 3000)
      }
    } catch (err) {
      console.error('Error updating status:', err)
      setError('Failed to update status')
      setTimeout(() => setError(''), 3000)
    }
  }

  const handleDownloadExcel = async (formId, eventName) => {
    try {
      setError('')
      
      // Fetch all applications in batches (API limit is 100 per request)
      let allApplications = []
      let page = 1
      let hasMore = true
      const limit = 100

      while (hasMore) {
        const response = await getUsheringApplications(formId, { page, limit })
        
        if (!response.success) {
          setError(response.message || 'Failed to fetch applications')
          setTimeout(() => setError(''), 3000)
          return
        }

        if (response.data && response.data.length > 0) {
          allApplications = [...allApplications, ...response.data]
          
          // Check if there are more pages
          hasMore = response.pagination?.hasNextPage || false
          page++
        } else {
          hasMore = false
        }
      }

      if (allApplications.length === 0) {
        setError('No applications found for this event')
        setTimeout(() => setError(''), 3000)
        return
      }

      // Prepare data for Excel
      const excelData = allApplications.map(app => ({
        'Name': `${app.student?.firstName || app.studentData?.firstName || ''} ${app.student?.lastName || app.studentData?.lastName || ''}`.trim() || 'N/A',
        'Email': app.student?.email || app.studentData?.email || 'N/A',
        'Phone Number': app.studentData?.phoneNumber || 'N/A',
        'Emergency Contact': app.studentData?.emergencyContact || 'N/A',
        'Date of Application': new Date(app.appliedAt).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
        'Team': app.selectedTeam || 'N/A'
      }))

      // Create worksheet and workbook
      const worksheet = XLSX.utils.json_to_sheet(excelData)
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Applications')

      // Generate filename with event name and date
      const filename = `${eventName.replace(/[^a-z0-9]/gi, '_')}_Ushering_Applications_${new Date().toISOString().split('T')[0]}.xlsx`

      // Download file
      XLSX.writeFile(workbook, filename)
    } catch (err) {
      console.error('Error downloading Excel:', err)
      setError('Failed to download applications data')
      setTimeout(() => setError(''), 3000)
    }
  }

  const handleDeleteForm = async (formId) => {
    try {
      setError('')
      const confirmDelete = window.confirm('Are you sure you want to delete this ushering need? This cannot be undone.')
      if (!confirmDelete) return

      const response = await deleteUsheringForm(formId)
      if (response.success) {
        setUsheringForms(prev => prev.filter(f => f._id !== formId))
        fetchTotalStats()
      } else {
        setError(response.message || 'Failed to delete ushering form')
        setTimeout(() => setError(''), 3000)
      }
    } catch (err) {
      console.error('Error deleting form:', err)
      setError('Failed to delete ushering form')
      setTimeout(() => setError(''), 3000)
    }
  }

  return (
    <div className="min-h-screen bg-theme-bg flex">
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
              <div>
                <h1 className="text-3xl font-bold text-theme-text">Ushers Management</h1>
                <p className="text-theme-muted mt-1">Manage ushering forms and applications</p>
              </div>
            </div>

            {/* Summary Stats */}
            {totalStats.totalForms > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <GlassCard className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-purple-500/20 rounded-lg">
                      <UserGroupIcon className="w-6 h-6 text-purple-400" />
                    </div>
                    <div>
                      <p className="text-sm text-theme-muted">Total Forms</p>
                      <p className="text-2xl font-bold text-theme-text">{totalStats.totalForms}</p>
                    </div>
                  </div>
                </GlassCard>
                <GlassCard className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-green-500/20 rounded-lg">
                      <CheckCircleIcon className="w-6 h-6 text-green-400" />
                    </div>
                    <div>
                      <p className="text-sm text-theme-muted">Total Applications</p>
                      <p className="text-2xl font-bold text-theme-text">
                        {totalStats.totalApplications}
                      </p>
                    </div>
                  </div>
                </GlassCard>
                <GlassCard className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-500/20 rounded-lg">
                      <ClockIcon className="w-6 h-6 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-sm text-theme-muted">Open Forms</p>
                      <p className="text-2xl font-bold text-theme-text">
                        {totalStats.openForms}
                      </p>
                    </div>
                  </div>
                </GlassCard>
              </div>
            )}

            {/* Filters */}
            <GlassCard className="p-4">
              <div className="flex items-center gap-4">
                <div>
                  <label className="block text-sm font-medium text-theme-text mb-2">
                    Status
                  </label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    className="px-4 py-2 bg-theme-input border border-theme-border rounded-lg text-theme-text focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="all">All</option>
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="upcoming"
                    checked={filters.upcoming}
                    onChange={(e) => setFilters({ ...filters, upcoming: e.target.checked })}
                    className="w-4 h-4 rounded border-theme-border"
                  />
                  <label htmlFor="upcoming" className="text-sm text-theme-text">
                    Upcoming only (deadline not passed)
                  </label>
                </div>
              </div>
            </GlassCard>

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/20 border border-red-500/30 text-black px-4 py-3 rounded-xl">
                {error}
              </div>
            )}

            {/* Ushering Forms Table */}
            <GlassCard className="overflow-hidden">
              {loading ? (
                <div className="flex items-center justify-center p-12">
                  <div className="text-theme-muted">Loading ushering forms...</div>
                </div>
              ) : usheringForms.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-center">
                  <UserGroupIcon className="w-16 h-16 text-theme-muted mb-4" />
                  <p className="text-theme-text text-lg font-medium">No Ushering Forms Found</p>
                  <p className="text-theme-muted mt-2">Create a new ushering form to get started</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-theme-card/50 border-b border-theme-border">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-medium text-theme-muted uppercase tracking-wider">
                          Event
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-theme-muted uppercase tracking-wider">
                          Ushers Needed
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-theme-muted uppercase tracking-wider">
                          Applications
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-theme-muted uppercase tracking-wider">
                          Compensation
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-theme-muted uppercase tracking-wider">
                          Signup Deadline
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-theme-muted uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-theme-muted uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-theme-border">
                      {usheringForms.map((form) => (
                        <tr key={form._id} className="hover:bg-theme-card/30 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="text-sm font-medium text-theme-text">
                                {form.event?.name || 'Unknown Event'}
                              </span>
                              <span className="text-xs text-theme-muted">
                                {(
                                  form.event?.type ||
                                  form.event?.eventType ||
                                  form.event?.category ||
                                  form.event?.kind ||
                                  (form.event?.isBazaar ? 'Bazaar' : form.event?.isTrip ? 'Trip' : form.event?.isConference ? 'Conference' : 'Event')
                                )}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <UserGroupIcon className="w-5 h-5 text-theme-muted" />
                              <span className="text-sm text-theme-text">
                                {form.neededUshersNumber}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm text-theme-text">
                              <span className={form.totalApplications >= form.neededUshersNumber ? 'text-green-400' : 'text-yellow-400'}>
                                {form.totalApplications}
                              </span>
                              <span className="text-theme-muted"> / {form.neededUshersNumber}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-theme-text line-clamp-2">
                              {form.compensation}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-sm text-theme-text">
                              <CalendarIcon className="w-4 h-4 text-theme-muted" />
                              {formatDate(form.signupDeadline)}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            {new Date(form.signupDeadline) < new Date() ? (
                              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-gray-500/20 text-gray-300">
                                <XCircleIcon className="w-4 h-4" />
                                Deadline Passed
                              </span>
                            ) : (
                              <select
                                value={form.isSignupOpen ? 'open' : 'closed'}
                                onChange={(e) => handleStatusChange(form._id, e.target.value)}
                                className={`px-3 py-1.5 border rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                                  form.isSignupOpen 
                                    ? 'bg-green-500/20 border-green-500/30 text-green-500' 
                                    : 'bg-red-500/20 border-red-500/30 text-red-400'
                                }`}
                              >
                                <option value="open">Open</option>
                                <option value="closed">Closed</option>
                              </select>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => handleDownloadExcel(form._id, form.event?.name || 'Event')}
                                className="text-purple-400 hover:text-purple-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                disabled={!form.totalApplications || form.totalApplications === 0}
                                title="Download applications as Excel"
                              >
                                <ArrowDownTrayIcon className="w-5 h-5" />
                              </button>
                              <button
                                onClick={() => handleDeleteForm(form._id)}
                                className="text-red-500 hover:text-red-400 transition-colors"
                                title="Delete ushering need"
                              >
                                <TrashIcon className="w-5 h-5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </GlassCard>
          </motion.div>
        </div>
      </main>
    </div>
  )
}

export default EOUshers
