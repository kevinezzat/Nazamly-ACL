import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../../components/Admin/sidebarAdmin'
import UsersTable from '../../components/Admin/userstable'
import GlassCard from '../../components/ui/GlassCard'
import { motion } from 'framer-motion'

const Admin = () => {
  const navigate = useNavigate()
  const [activeItem, setActiveItem] = useState('users')
  const [searchQuery, setSearchQuery] = useState('')

  const handleSidebarSelect = (item) => {
    console.log('Selected item:', item)
    
    // Handle navigation for specific items
    if (item.id === 'bazaar') {
      navigate('/admin/bazaars')
      return
    }
    if (item.id === 'booths') {
      navigate('/admin/booths')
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
    if (item.id === 'loyalty-partners') {
      navigate('/admin/loyalty-partners')
      return
    }
    
    setActiveItem(item.id)
  }

  const handleSearch = (query) => {
    setSearchQuery(query)
    console.log('Search query:', query)
  }

  const handleAddUser = () => {
    navigate('/admin/adduser')
  }

  const handleViewRequests = () => {
    navigate('/admin/requests')
  }

  const renderMainContent = () => {
    switch (activeItem) {
      case 'users':
        return (
          <UsersTable 
            searchQuery={searchQuery} 
            onAddUser={handleAddUser}
            onSearch={handleSearch}
            onViewRequests={handleViewRequests}
          />
        )
      
      
      case 'dashboard':
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            <h1 className="text-3xl font-bold" style={{ color: 'var(--text-main)' }}>Admin Dashboard</h1>
            
            <GlassCard className="p-6">
              <div className="space-y-4">
                <h2 className="text-xl font-semibold" style={{ color: 'var(--text-main)' }}>Overview</h2>
                <div style={{ color: 'var(--text-muted)' }}>
                  <p>Welcome to the admin dashboard</p>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        )
      
      default:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            <h1 className="text-3xl font-bold" style={{ color: 'var(--text-main)' }}>Admin Panel</h1>
            
            <GlassCard className="p-6">
              <div className="space-y-4">
                <h2 className="text-xl font-semibold" style={{ color: 'var(--text-main)' }}>Welcome</h2>
                <div style={{ color: 'var(--text-muted)' }}>
                  <p>Select an option from the sidebar to get started</p>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        )
    }
  }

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
          {renderMainContent()}
        </div>
      </main>
    </div>
  )
}

export default Admin