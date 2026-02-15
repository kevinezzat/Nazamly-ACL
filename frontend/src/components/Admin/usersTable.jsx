import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import GlassCard from '../ui/GlassCard'
import FilterCards from './filterCards'
import { getUsers, updateUserRole, updateUserStatus, deleteUser } from '../../services/adminService'

const UsersTable = ({ searchQuery, onAddUser, onSearch, onViewRequests }) => {
  const [activeFilter, setActiveFilter] = useState('all')
  const [editingRole, setEditingRole] = useState(null)
  const [editingStatus, setEditingStatus] = useState(null)
  const [usersData, setUsersData] = useState([])
  const [totalCounts, setTotalCounts] = useState({
    total: 0,
    staff: 0,
    ta: 0,
    professor: 0,
    new: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  })

  const roleOptions = ['staff', 'ta', 'professor']
  const statusOptions = ['Active', 'Blocked']

  // Fetch total counts for filter cards
  const fetchTotalCounts = async () => {
    try {
      // Get total count from pagination info
      const totalResponse = await getUsers({ limit: 1 })
      const total = totalResponse.success ? (totalResponse.pagination?.totalCount || 0) : 0
      
      // Get role-specific counts using pagination info from filtered queries
      const [staffResponse, taResponse, professorResponse] = await Promise.all([
        getUsers({ role: 'Staff', limit: 1 }),
        getUsers({ role: 'TA', limit: 1 }),
        getUsers({ role: 'Professor', limit: 1 })
      ])
      
      // For debugging
      console.log('Total response:', totalResponse)
      console.log('Staff response:', staffResponse)
      console.log('TA response:', taResponse)
      console.log('Professor response:', professorResponse)
      
      // Calculate new users from a sample
      const recentResponse = await getUsers({ limit: 100 })
      let newUsersCount = 0
      if (recentResponse.success) {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        newUsersCount = recentResponse.data.filter(user => 
          new Date(user.createdAt) > thirtyDaysAgo
        ).length
      }
      
      setTotalCounts({
        total,
        staff: staffResponse.success ? (staffResponse.pagination?.totalCount || 0) : 0,
        ta: taResponse.success ? (taResponse.pagination?.totalCount || 0) : 0,
        professor: professorResponse.success ? (professorResponse.pagination?.totalCount || 0) : 0,
        new: newUsersCount
      })
    } catch (error) {
      console.error('Error fetching total counts:', error)
    }
  }

  // Fetch users data
  const fetchUsers = async (filters = {}) => {
    setLoading(true)
    setError('')
    
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...filters
      }
      
      console.log('Fetching users with params:', params)
      
      // Only send search to backend if it looks like an email search
      // Otherwise, rely on frontend filtering for better search experience
      if (searchQuery && searchQuery.includes('@')) {
        params.search = searchQuery
      }
      
      // For "new" filter, fetch all users and filter on frontend
      // For role filters, send role to backend
      if (activeFilter !== 'all' && activeFilter !== 'new') {
        // Map frontend filter values to backend role values
        const roleMap = {
          'staff': 'Staff',
          'ta': 'TA', 
          'professor': 'Professor'
        }
        params.role = roleMap[activeFilter] || activeFilter
      }
      
      // If filtering by "new", we need to fetch more users to have enough data
      if (activeFilter === 'new') {
        params.limit = 100 // Fetch more users to find new ones
      }
      
      const response = await getUsers(params)
      
      if (response.success) {
        // Transform backend data to match frontend structure
        const transformedUsers = response.data.map(user => {
          // Handle different user types and their specific fields
          let name = ''
          let company = 'N/A'
          
          if (user.role === 'Vendor') {
            name = user.CompanyName || 'Unknown Vendor'
            company = user.CompanyName || 'N/A'
          } else if (user.firstName && user.lastName) {
            name = `${user.firstName} ${user.lastName}`
            company = user.universityId ? 'GUC' : 'N/A'
          } else {
            name = user.email.split('@')[0] // Fallback to email username
            company = 'N/A'
          }
          
          return {
            id: user._id,
            name: name,
            email: user.email,
            phone: user.phone || "(201) 555 - 0124", // Default phone if not provided
            location: user.location || "Cairo, Egypt", // Default location if not provided
            company: company,
            status: user.status, // Keep original status: Active or Blocked
            avatar: name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2),
            role: user.role.toLowerCase(),
            createdAt: user.createdAt,
            universityId: user.universityId
          }
        })
        
        setUsersData(transformedUsers)
        
        // Handle pagination - check if pagination exists in response
        if (response.pagination) {
          setPagination(prev => ({
            ...prev,
            total: response.pagination.totalCount,
            totalPages: response.pagination.totalPages
          }))
        } else {
          // Fallback if no pagination info
          setPagination(prev => ({
            ...prev,
            total: transformedUsers.length,
            totalPages: 1
          }))
        }
      } else {
        setError(response.error || 'Failed to fetch users')
      }
    } catch (error) {
      // Only show error if it's not an aborted request
      if (error.name !== 'AbortError') {
        setError('Failed to fetch users')
        console.error('Error fetching users:', error)
      }
    } finally {
      setLoading(false)
    }
  }

  // Handle clicking outside dropdown to close it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (editingStatus !== null && !event.target.closest('.status-dropdown')) {
        setEditingStatus(null)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [editingStatus])

  // Load users on component mount and when dependencies change
  useEffect(() => {
    console.log('Fetching users with dependencies:', { activeFilter, searchQuery, pagination })
    const timeoutId = setTimeout(() => {
      fetchUsers()
    }, 300) // Debounce search by 300ms

    return () => clearTimeout(timeoutId)
  }, [activeFilter, pagination.page, pagination.limit])

  // Separate effect for email searches (backend search)
  useEffect(() => {
    if (searchQuery && searchQuery.includes('@')) {
      console.log('Backend email search:', searchQuery)
      const timeoutId = setTimeout(() => {
        fetchUsers()
      }, 500) // Longer debounce for backend searches

      return () => clearTimeout(timeoutId)
    }
  }, [searchQuery])

  // Fetch total counts on mount
  useEffect(() => {
    fetchTotalCounts()
  }, [])

  const handleRoleChange = async (userId, newRole) => {
    try {
      const response = await updateUserRole(userId, newRole)
      
      if (response.success) {
        // Update local state
        setUsersData(prevUsers => 
          prevUsers.map(user => 
            user.id === userId ? { ...user, role: newRole } : user
          )
        )
        setEditingRole(null)
      } else {
        setError(response.error)
      }
    } catch (error) {
      setError('Failed to update user role')
      console.error('Error updating role:', error)
    }
  }

  const handleStatusChange = async (userId, newStatus) => {
    try {
      const response = await updateUserStatus(userId, newStatus)
      
      if (response.success) {
        // Update local state
        setUsersData(prevUsers => 
          prevUsers.map(user => 
            user.id === userId ? { ...user, status: newStatus } : user
          )
        )
        setEditingStatus(null)
      } else {
        setError(response.error)
      }
    } catch (error) {
      setError('Failed to update user status')
      console.error('Error updating status:', error)
    }
  }

  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        const response = await deleteUser(userId)
        
        if (response.success) {
          // Remove user from local state
          setUsersData(prevUsers => prevUsers.filter(user => user.id !== userId))
        } else {
          setError(response.error)
        }
      } catch (error) {
        setError('Failed to delete user')
        console.error('Error deleting user:', error)
      }
    }
  }

  // Filter users based on search query and active filter
  const filteredUsers = usersData.filter(user => {
    // Search filter - comprehensive search across multiple fields
    const searchMatch = !searchQuery || searchQuery === '' || 
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (user.company && user.company.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (user.location && user.location.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (user.role && user.role.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (user.status && user.status.toLowerCase().includes(searchQuery.toLowerCase()))
    
    // Role filter
    let roleMatch = false
    
    if (activeFilter === 'all') {
      roleMatch = true
    } else if (activeFilter === 'new') {
      // Check if user was created in the last 30 days
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      const userCreatedAt = new Date(user.createdAt)
      roleMatch = userCreatedAt > thirtyDaysAgo
    } else if (activeFilter === 'staff') {
      roleMatch = user.role === 'staff'
    } else if (activeFilter === 'ta') {
      roleMatch = user.role === 'ta'
    } else if (activeFilter === 'professor') {
      roleMatch = user.role === 'professor'
    }
    
    return searchMatch && roleMatch
  })

  // Debug logging for new filter
  React.useEffect(() => {
    if (activeFilter === 'new') {
      console.log('=== NEW FILTER DEBUG ===')
      console.log('Total users loaded:', usersData.length)
      console.log('Filtered new users:', filteredUsers.length)
      console.log('30 days ago date:', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
      console.log('Users creation dates sample:', usersData.slice(0, 5).map(u => ({ 
        name: u.name, 
        createdAt: u.createdAt, 
        createdAtDate: new Date(u.createdAt),
        isNew: new Date(u.createdAt) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      })))
      console.log('========================')
    }
  }, [usersData, filteredUsers, activeFilter])

  const handleFilterClick = (filterType) => {
    setActiveFilter(activeFilter === filterType ? 'all' : filterType)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      {/* Header with search and add user button */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-main)' }}>Users</h1>
        <div className="flex items-center gap-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search for..."
              value={searchQuery || ''}
              onChange={(e) => onSearch && onSearch(e.target.value)}
              className="w-80 px-4 py-2 rounded-lg focus:outline-none focus:border-blue-500"
              style={{ 
                backgroundColor: 'var(--glass-bg)', 
                color: 'var(--text-main)', 
                border: '1px solid var(--glass-border)' 
              }}
            />
            <svg className="absolute right-3 top-2.5 w-5 h-5" style={{ color: 'var(--text-muted)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={onAddUser}
              className="px-4 py-2 text-white rounded-lg transition-colors hover:opacity-90"
              style={{ backgroundColor: '#4F4CEE' }}
            >
              Add user
            </button>
            <button 
              onClick={onViewRequests || (() => window.location.href = '/admin/requests')}
              className="px-4 py-2 text-white rounded-lg transition-colors hover:opacity-90"
              style={{ backgroundColor: '#4F4CEE' }}
            >
              View Requests
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4 text-red-400">
          {error}
        </div>
      )}

      {/* Statistics Cards */}
      <FilterCards 
        users={(() => {
          // Use static data based on totalCounts to prevent changing numbers
          console.log('Creating FilterCards data with totalCounts:', totalCounts)
          const staticUsers = []
          
          // Create consistent mock users for each role
          for (let i = 0; i < totalCounts.staff; i++) {
            staticUsers.push({ role: 'staff', createdAt: '2024-01-01T00:00:00Z' })
          }
          for (let i = 0; i < totalCounts.ta; i++) {
            staticUsers.push({ role: 'ta', createdAt: '2024-01-01T00:00:00Z' })
          }
          for (let i = 0; i < totalCounts.professor; i++) {
            staticUsers.push({ role: 'professor', createdAt: '2024-01-01T00:00:00Z' })
          }
          
          // Add remaining users as regular users
          const remainingUsers = totalCounts.total - (totalCounts.staff + totalCounts.ta + totalCounts.professor)
          for (let i = 0; i < remainingUsers; i++) {
            staticUsers.push({ role: 'user', createdAt: '2024-01-01T00:00:00Z' })
          }
          
          // Add the exact number of new users with recent dates
          for (let i = 0; i < totalCounts.new && i < staticUsers.length; i++) {
            staticUsers[i] = { ...staticUsers[i], createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString() }
          }
          
          console.log('Static users created for FilterCards:', staticUsers.length, 'users')
          console.log('Role breakdown:', {
            staff: staticUsers.filter(u => u.role === 'staff').length,
            ta: staticUsers.filter(u => u.role === 'ta').length,
            professor: staticUsers.filter(u => u.role === 'professor').length,
            user: staticUsers.filter(u => u.role === 'user').length
          })
          
          return staticUsers
        })()}
        activeFilter={activeFilter}
        onFilterClick={handleFilterClick}
        labels={{
          third: 'Staff',
          fourth: 'TAs',
          fifth: 'Professors'
        }}
      />

      {/* Users Table */}
      <GlassCard className="p-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold" style={{ color: 'var(--text-main)' }}>
                {activeFilter === 'all' ? 'All Users' : 
                 activeFilter === 'new' ? 'New Users (Last 30 Days)' :
                 activeFilter === 'staff' ? 'Staff Users' :
                 activeFilter === 'ta' ? 'TA Users' :
                 activeFilter === 'professor' ? 'Professor Users' : 'All Users'}
              </h2>
              {activeFilter !== 'all' && (
                <button 
                  onClick={() => setActiveFilter('all')}
                  className="text-sm text-blue-400 hover:text-blue-300 mt-1"
                >
                  Clear filter
                </button>
              )}
            </div>
            <span className="text-sm" style={{ color: 'var(--text-muted)' }}>1–{filteredUsers.length} of {usersData.length}</span>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                  <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>
                    <input type="checkbox" className="rounded" />
                  </th>
                  <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Name ↑</th>
                  <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Company ↑</th>
                  <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Role ↑</th>
                  <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}>Status ↑</th>
                  <th className="text-left py-3 px-4 font-medium" style={{ color: 'var(--text-muted)' }}></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                      <div className="flex items-center justify-center space-x-2">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
                        <span>Loading users...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                      No users found
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-white/5" style={{ borderBottom: '1px solid var(--glass-border)' }}>
                    <td className="py-3 px-4">
                      <input type="checkbox" className="rounded" />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-medium">
                          {user.avatar}
                        </div>
                        <div>
                          <div className="font-medium" style={{ color: 'var(--text-main)' }}>{user.name}</div>
                          <div className="text-sm" style={{ color: 'var(--text-muted)' }}>{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
                          <span className="text-xs font-bold text-gray-900">
                            {user.company.charAt(0)}
                          </span>
                        </div>
                        <span style={{ color: 'var(--text-muted)' }}>{user.company}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4" style={{ color: 'var(--text-muted)' }}>
                      {user.role === 'ta' ? 'TA' : user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="relative status-dropdown">
                        {editingStatus === user.id ? (
                          <div className="absolute top-0 left-0 z-10 bg-gray-800 border border-gray-700 rounded-lg shadow-lg min-w-[100px]">
                            {statusOptions.map(status => (
                              <button
                                key={status}
                                onClick={() => handleStatusChange(user.id, status)}
                                className={`w-full text-left px-3 py-2 text-xs font-medium transition-colors first:rounded-t-lg last:rounded-b-lg hover:bg-gray-700 ${
                                  status === 'Active' 
                                    ? 'text-green-400 hover:bg-green-900/30' 
                                    : 'text-red-400 hover:bg-red-900/30'
                                }`}
                              >
                                {status}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <button
                            onClick={() => setEditingStatus(user.id)}
                            className={`inline-flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border transition-colors min-w-[100px] ${
                              user.status === 'Active' 
                                ? 'bg-green-900/50 text-green-400 border-green-700/50 hover:bg-green-900/70' 
                                : 'bg-red-900/50 text-red-400 border-red-700/50 hover:bg-red-900/70'
                            }`}
                          >
                            <span>{user.status}</span>
                            <svg className="w-3 h-3 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <button className="hover:text-white" style={{ color: 'var(--text-muted)' }}>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button 
                          className="hover:text-red-400"
                          style={{ color: 'var(--text-muted)' }}
                          onClick={() => handleDeleteUser(user.id)}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-4">
            <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {pagination.total > 0 ? `1–${Math.min(pagination.page * pagination.limit, pagination.total)} of ${pagination.total}` : '0 of 0'}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm mr-2" style={{ color: 'var(--text-muted)' }}>Rows per page:</span>
              <select 
                className="border rounded px-2 py-1 text-sm focus:outline-none focus:border-blue-500"
                style={{ backgroundColor: 'var(--card-bg)', color: 'var(--text-main)', borderColor: 'var(--glass-border)' }}
                value={pagination.limit}
                onChange={(e) => setPagination(prev => ({ ...prev, limit: parseInt(e.target.value), page: 1 }))}
              >
                <option value="10" style={{ backgroundColor: 'var(--card-bg)', color: 'var(--text-main)' }}>10</option>
                <option value="25" style={{ backgroundColor: 'var(--card-bg)', color: 'var(--text-main)' }}>25</option>
                <option value="50" style={{ backgroundColor: 'var(--card-bg)', color: 'var(--text-main)' }}>50</option>
              </select>
              <button 
                className="p-1 hover:text-white disabled:opacity-50"
                style={{ color: 'var(--text-muted)' }}
                disabled={pagination.page <= 1}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button 
                className="p-1 hover:text-white disabled:opacity-50"
                style={{ color: 'var(--text-muted)' }}
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  )
}

export default UsersTable
