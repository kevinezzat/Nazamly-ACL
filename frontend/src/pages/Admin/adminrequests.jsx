import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../../components/Admin/sidebarAdmin'
import UsersTable from '../../components/Admin/userstable'
import FilterCards from '../../components/Admin/filterCards'
import GlassCard from '../../components/ui/GlassCard'
import { motion } from 'framer-motion'
import { getSignupRequests, approveSignupRequest, rejectSignupRequest } from '../../services/adminService'
import { toast } from 'react-hot-toast'

const AdminRequests = () => {
  const navigate = useNavigate()
  const [activeItem, setActiveItem] = useState('requests')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedRoles, setSelectedRoles] = useState({}) // Track selected roles for each request

  // Fetch signup requests from API
  useEffect(() => {
    fetchRequests()
  }, [])

  // Refetch when search query changes (with debounce)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery !== '') {
        fetchRequests()
      }
    }, 500) // 500ms debounce

    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  const fetchRequests = async () => {
    setLoading(true)
    try {
      const result = await getSignupRequests({
        page: 1,
        limit: 100,
        search: searchQuery
      })
      if (result.success) {
        // Transform the data to match frontend structure
        const transformedRequests = result.data.map(request => ({
          id: request._id,
          email: request.email,
          firstName: request.firstName,
          lastName: request.lastName,
          universityId: request.universityId,
          status: request.status,
          assignedRole: request.assignedRole,
          createdAt: request.createdAt
        }))
        setRequests(transformedRequests)
      } else {
        toast.error(result.error || 'Failed to fetch signup requests')
        setRequests([]) // Set empty array on error
      }
    } catch (error) {
      console.error('Error fetching requests:', error)
      toast.error('Failed to fetch signup requests')
      setRequests([]) // Set empty array on error
    } finally {
      setLoading(false)
    }
  }

  const handleRoleAssignment = async (requestId, selectedRole) => {
    try {
      // When a role is assigned, the user gets approved automatically
      const result = await approveSignupRequest(requestId, selectedRole)
      if (result.success) {
        toast.success(`User approved with role: ${selectedRole}!`)
        // Clear the selected role for this request
        setSelectedRoles(prev => {
          const updated = { ...prev }
          delete updated[requestId]
          return updated
        })
        await fetchRequests() // Refresh data
      } else {
        toast.error(result.error || 'Failed to assign role and approve user')
      }
    } catch (error) {
      console.error('Error assigning role:', error)
      toast.error('Failed to assign role and approve user')
    }
  }

  const handleRoleSelection = (requestId, role) => {
    setSelectedRoles(prev => ({
      ...prev,
      [requestId]: role
    }))
  }

  const handleAcceptRequest = async (requestId) => {
    const selectedRole = selectedRoles[requestId]
    if (!selectedRole) {
      toast.error('Please select a role before accepting the request')
      return
    }
    await handleRoleAssignment(requestId, selectedRole)
  }

  const handleReject = async (requestId) => {
    try {
      const result = await rejectSignupRequest(requestId)
      if (result.success) {
        toast.success('Request rejected successfully!')
        await fetchRequests() // Refresh data
      } else {
        toast.error(result.error || 'Failed to reject request')
      }
    } catch (error) {
      console.error('Error rejecting request:', error)
      toast.error('Failed to reject request')
    }
  }

  const handleSidebarSelect = (item) => {
    console.log('Selected item:', item)
    
    if (item.id === 'users') {
      navigate('/admin')
      return
    }
    if (item.id === 'events') {
      navigate('/admin/events')
      return
    }
    if (item.id === 'bazaar') {
      navigate('/admin/bazaars')
      return
    }
    if (item.id === 'booths') {
      navigate('/admin/booths')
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
    
    setActiveItem(item.id)
  }

  const handleSearch = (query) => {
    setSearchQuery(query)
  }

  const handleFilterClick = (filterType) => {
    setActiveFilter(filterType)
  }

  // Filter requests based on search query and active filter
  const filteredRequests = requests.filter(request => {
    const searchMatch = searchQuery === '' || 
      request.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.universityId.toLowerCase().includes(searchQuery.toLowerCase())
    
    // Map FilterCards filter IDs to request statuses
    let statusMatch = false
    if (activeFilter === 'all') {
      statusMatch = true
    } else if (activeFilter === 'staff') { // Pending requests
      statusMatch = request.status === 'Pending'
    } else if (activeFilter === 'ta') { // Approved requests
      statusMatch = request.status === 'Approved'
    } else if (activeFilter === 'new') { // Recent requests (last 30 days)
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      statusMatch = new Date(request.createdAt) > thirtyDaysAgo
    } else if (activeFilter === 'professor') { // Verified/completed requests
      statusMatch = request.status === 'Verified'
    } else {
      // Fallback for original filter names
      statusMatch = request.status === activeFilter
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
              <div className="flex items-center">
                <button
                  onClick={() => navigate('/admin')}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-200 mr-4"
                  style={{ 
                    backgroundColor: 'var(--card-bg)', 
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-secondary)'
                  }}
                >
                  <svg 
                    className="w-4 h-4" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M15 19l-7-7 7-7" 
                    />
                  </svg>
                  Back to Users
                </button>
                <h1 className="text-2xl font-bold" style={{ color: 'var(--text-main)' }}>User Signup Requests</h1>
              </div>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search requests..."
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

            {/* Filter Cards */}
            <FilterCards 
              users={(() => {
                // Create mock data structure that FilterCards can understand
                // Map requests to a format that works with FilterCards filtering logic
                const mockRequests = []
                
                // Create entries for each request with appropriate role mapping
                requests.forEach(request => {
                  let mappedRole = 'user' // default role
                  if (request.status === 'Pending') {
                    mappedRole = 'staff' // Map pending to staff for filtering
                  } else if (request.status === 'Approved') {
                    mappedRole = 'ta' // Map approved to ta for filtering
                  } else if (request.status === 'Verified') {
                    mappedRole = 'professor' // Map verified to professor for filtering
                  }
                  
                  mockRequests.push({
                    role: mappedRole,
                    createdAt: request.createdAt
                  })
                })
                
                return mockRequests
              })()}
              activeFilter={activeFilter}
              onFilterClick={handleFilterClick}
              labels={{
                first: 'Total Requests',
                second: 'Recent Requests',
                third: 'Pending',
                fourth: 'Approved',
                fifth: 'Verified'
              }}
            />

            {/* Requests Table */}
            <GlassCard className="p-6 border" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold" style={{ color: 'var(--text-main)' }}>
                    {activeFilter === 'all' ? 'All Requests' : 
                     activeFilter === 'staff' ? 'Pending Requests' :
                     activeFilter === 'ta' ? 'Approved Requests' :
                     activeFilter === 'professor' ? 'Verified Requests' :
                     activeFilter === 'new' ? 'Recent Requests' :
                     'Requests'}
                  </h2>
                  <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    {filteredRequests.length} of {requests.length}
                  </span>
                </div>
                
                <div className="overflow-x-auto">
                  {loading ? (
                    <div className="text-center py-8">
                      <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: 'var(--text-main)' }}></div>
                      <p className="mt-2" style={{ color: 'var(--text-muted)' }}>Loading requests...</p>
                    </div>
                  ) : (
                    <table className="w-full">
                      <thead>
                        <tr className="border-b" style={{ borderColor: 'var(--border-color)' }}>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Name</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Email</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>University ID</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Requested Role</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Status</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Date</th>
                          <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRequests.length === 0 ? (
                          <tr>
                            <td colSpan="7" className="py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                              No requests found
                            </td>
                          </tr>
                        ) : (
                          filteredRequests.map((request) => (
                            <tr key={request.id} className="border-b transition-colors" style={{ borderColor: 'var(--border-color)' }}>
                              <td className="py-3 px-4">
                                <div className="font-medium" style={{ color: 'var(--text-main)' }}>
                                  {request.firstName} {request.lastName}
                                </div>
                              </td>
                              <td className="py-3 px-4" style={{ color: 'var(--text-secondary)' }}>
                                {request.email}
                              </td>
                              <td className="py-3 px-4" style={{ color: 'var(--text-secondary)' }}>
                                {request.universityId}
                              </td>
                              <td className="py-3 px-4">
                                {request.status === 'Pending' ? (
                                  <select
                                    onChange={(e) => {
                                      if (e.target.value) {
                                        handleRoleSelection(request.id, e.target.value)
                                      }
                                    }}
                                    value={selectedRoles[request.id] || ''}
                                    className="px-3 py-2 rounded-lg text-xs font-medium border focus:outline-none transition-colors min-w-[120px]"
                                    style={{
                                      backgroundColor: 'var(--input-bg)',
                                      color: 'var(--text-main)',
                                      borderColor: 'var(--border-color)'
                                    }}
                                  >
                                    <option value="" disabled style={{ backgroundColor: 'var(--card-bg)', color: 'var(--text-main)' }}>
                                      Select Role
                                    </option>
                                    <option value="Staff" style={{ backgroundColor: 'var(--card-bg)', color: 'var(--text-main)' }}>
                                      Staff
                                    </option>
                                    <option value="TA" style={{ backgroundColor: 'var(--card-bg)', color: 'var(--text-main)' }}>
                                      TA
                                    </option>
                                    <option value="Professor" style={{ backgroundColor: 'var(--card-bg)', color: 'var(--text-main)' }}>
                                      Professor
                                    </option>
                                  </select>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border"
                                    style={{
                                      backgroundColor: 'var(--input-bg)',
                                      color: 'var(--text-main)',
                                      borderColor: 'var(--border-color)'
                                    }}
                                  >
                                    {request.assignedRole || 'Not Assigned'}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                  request.status === 'Pending' 
                                    ? 'bg-yellow-900/50 text-yellow-400 border border-yellow-700/50'
                                    : request.status === 'Approved'
                                    ? 'bg-blue-900/50 text-blue-400 border border-blue-700/50'
                                    : request.status === 'Verified'
                                    ? 'bg-green-900/50 text-green-400 border border-green-700/50'
                                    : request.status === 'Rejected'
                                    ? 'bg-red-900/50 text-red-400 border border-red-700/50'
                                    : 'bg-gray-900/50 text-gray-400 border border-gray-700/50'
                                }`}>
                                  {request.status}
                                </span>
                              </td>
                              <td className="py-3 px-4" style={{ color: 'var(--text-secondary)' }}>
                                {new Date(request.createdAt).toLocaleDateString()}
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex gap-2">
                                  {request.status === 'Pending' && (
                                    <>
                                      <button
                                        onClick={() => handleAcceptRequest(request.id)}
                                        disabled={!selectedRoles[request.id]}
                                        className={`px-3 py-1 rounded-md text-xs font-medium transition-colors duration-200 ${
                                          selectedRoles[request.id]
                                            ? 'bg-green-600 hover:bg-green-700 text-white cursor-pointer'
                                            : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                                        }`}
                                        title={selectedRoles[request.id] ? "Accept request with selected role" : "Please select a role first"}
                                      >
                                        Accept
                                      </button>
                                      <button
                                        onClick={() => handleReject(request.id)}
                                        className="px-3 py-1 rounded-md text-xs font-medium bg-red-600 hover:bg-red-700 text-white transition-colors duration-200"
                                        title="Reject request"
                                      >
                                        Reject
                                      </button>
                                    </>
                                  )}
                                  {request.status !== 'Pending' && (
                                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                      {request.status === 'Approved' ? 'Approved' : 
                                       request.status === 'Verified' ? 'Verified' : 
                                       request.status === 'Rejected' ? 'Rejected' : 'No actions'}
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </main>
    </div>
  )
}

export default AdminRequests