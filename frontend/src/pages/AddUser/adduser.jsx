import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../../components/Admin/sidebarAdmin'
import AddUsersTable from '../../components/Admin/addUsersTable'
import FloatingShapes from '../../components/animations/FloatingShapes'
import GlassCard from '../../components/ui/GlassCard'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import { motion } from 'framer-motion'
import { createUser } from '../../services/adminService'
import { toast } from 'react-hot-toast'

const AddUser = () => {
  const navigate = useNavigate()
  const [activeItem, setActiveItem] = useState('users')
  const [searchQuery, setSearchQuery] = useState('')
  const [creating, setCreating] = useState(false)

  const handleSidebarSelect = (item) => {
    console.log('Selected item:', item)
    
    // Handle navigation for specific items
    if (item.id === 'users') {
      navigate('/admin')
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
    
    setActiveItem(item.id)
  }

  const handleSearch = (query) => {
    setSearchQuery(query)
    console.log('Search query:', query)
  }

  const handleFormSubmit = async (formData) => {
    try {
      setCreating(true)
      console.log('Admin user creation submitted:', formData)
      
      // Validate required fields
      if (!formData.adminName || !formData.email || !formData.password || !formData.role) {
        toast.error('Please fill in all required fields')
        return
      }
      
      // Transform formData to match admin API expectations
      const userData = {
        adminName: formData.adminName,
        email: formData.email,
        password: formData.password,
        role: formData.role
      }

      console.log('Sending userData to API:', userData)
      const response = await createUser(userData, formData.role)
      console.log('API Response:', response)
      
      if (response.success) {
        toast.success(response.message || 'Admin user created successfully!')
        // Navigate back to users list after successful creation
        setTimeout(() => {
          navigate('/admin')
        }, 1500)
      } else {
        console.error('API Error:', response.error)
        toast.error(response.error || 'Failed to create admin user')
      }
    } catch (error) {
      console.error('Unexpected error creating admin user:', error)
      toast.error('An unexpected error occurred')
    } finally {
      setCreating(false)
    }
  }

  const handleFormCancel = () => {
    console.log('User creation cancelled')
    // Navigate back to users list
    navigate('/admin')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex">
      {/* Floating background shapes */}
      <FloatingShapes />
      
      {/* Sidebar */}
      <Sidebar 
        activeId={activeItem}
        onSelect={handleSidebarSelect}
        onSearch={handleSearch}
      />
      
      {/* Main content area */}
      <main className="flex-1 relative z-10 p-6">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            {/* Back to Users Button */}
            <div className="flex items-center">
              <button
                onClick={() => navigate('/admin')}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-300 hover:text-white bg-white/10 hover:bg-white/20 rounded-lg border border-white/20 transition-all duration-200"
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
            </div>
            
            <AddUsersTable 
              onSubmit={handleFormSubmit}
              onCancel={handleFormCancel}
              loading={creating}
            />
          </motion.div>
        </div>
      </main>
    </div>
  )
}

export default AddUser
