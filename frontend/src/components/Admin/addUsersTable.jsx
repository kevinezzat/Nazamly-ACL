import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { FaEye, FaEyeSlash } from 'react-icons/fa'
import GlassCard from '../ui/GlassCard'
import Button from '../ui/Button'
import Input from '../ui/Input'
import { createUser } from '../../services/adminService'

const AddUsersTable = ({ onSubmit, onCancel, loading: externalLoading }) => {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    adminName: '',
    email: '',
    password: '',
    role: 'Admin'
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Use external loading state if provided, otherwise use internal
  const isLoading = externalLoading !== undefined ? externalLoading : loading

  const handleInputChange = (e) => {
    const { name, value } = e.target
    
    // If role is changing, clear role-specific fields if needed
    if (name === 'role') {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    // Validate required fields based on role
    if (!formData.email || !formData.password) {
      setError('Email and password are required')
      return
    }

    if (!formData.adminName) {
      setError('Admin name is required')
      return
    }

    // Validate email format for admin users
    if (!formData.email.includes('@')) {
      setError('Please enter a valid email address')
      return
    }

    // Suggest institutional email for admin users
    if (!formData.email.includes('@guc.edu.eg')) {
      console.warn('Non-institutional email detected for admin user')
    }

    // Use parent's submit handler if provided
    if (onSubmit) {
      onSubmit(formData)
    } else {
      // Fallback to internal API call if no parent handler
      setLoading(true)
      try {
        console.log('AddUsersTable: Creating admin user internally')
        
        // Transform formData to match admin API expectations
        const userData = {
          adminName: formData.adminName,
          email: formData.email,
          password: formData.password,
          role: formData.role
        }

        console.log('AddUsersTable: Sending userData:', userData)
        const response = await createUser(userData, formData.role)
        console.log('AddUsersTable: Received response:', response)
        
        if (response.success) {
          setSuccess('Admin user created successfully!')
          
          // Clear form after successful creation
          setTimeout(() => {
            setFormData({
              adminName: '',
              email: '',
              password: '',
              role: 'Admin'
            })
            setSuccess('')
            navigate('/admin') // Navigate back to admin page
          }, 2000)
        } else {
          console.error('AddUsersTable: API Error:', response.error)
          setError(response.error || 'Failed to create admin user')
        }
      } catch (error) {
        console.error('AddUsersTable: Unexpected error:', error)
        setError('An unexpected error occurred while creating the admin user')
      } finally {
        setLoading(false)
      }
    }
  }

  const handleCancel = () => {
    // Clear form
    setFormData({
      adminName: '',
      email: '',
      password: '',
      role: 'Admin'
    })
    if (onCancel) {
      onCancel()
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Add New User</h1>
          <p className="text-gray-400 mt-1">Create a new admin or events office account</p>
        </div>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4 text-red-400">
          {error}
        </div>
      )}
      
      {success && (
        <div className="bg-green-900/20 border border-green-700/50 rounded-lg p-4 text-green-400">
          {success}
        </div>
      )}

      {/* Add User Form */}
      <GlassCard className="p-8 bg-blue-900/10 border-blue-700/20">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Admin Name */}
            <div>
              <label className="block text-white font-medium mb-2">
                Admin Name *
              </label>
              <Input
                type="text"
                name="adminName"
                value={formData.adminName}
                onChange={handleInputChange}
                placeholder="Enter admin full name"
                required
                className="w-full"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-white font-medium mb-2">
                Email *
              </label>
              <Input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="admin@guc.edu.eg"
                required
                className="w-full"
              />
              <p className="text-xs text-gray-400 mt-1">
                Use institutional email address (@guc.edu.eg)
              </p>
            </div>

            {/* Password */}
            <div>
              <label className="block text-white font-medium mb-2">
                Password *
              </label>
              <Input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="Enter password (min 8 characters)"
                required
                className="w-full"
                rightAdornment={
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="p-2 text-white/80 hover:text-white transition-colors"
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                }
              />
              <p className="text-xs text-gray-400 mt-1">
                Minimum 8 characters required
              </p>
            </div>

            {/* Role */}
            <div>
              <label className="block text-white font-medium mb-2">
                Role *
              </label>
              <select
                name="role"
                value={formData.role}
                onChange={handleInputChange}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/60 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                required
              >
                <option value="Admin" className="bg-gray-800">Admin</option>
                <option value="EventOffice" className="bg-gray-800">Events Office</option>
              </select>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-4 pt-6 border-t border-white/10">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              className="px-6 py-2"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="px-8 py-2"
              disabled={isLoading}
            >
              {isLoading ? 'Creating...' : 'Create User'}
            </Button>
          </div>
        </form>
      </GlassCard>

      {/* Preview Card */}
      <GlassCard className="p-6 bg-gray-900/20 border-gray-700/30">
        <h3 className="text-lg font-semibold text-white mb-4">Preview</h3>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-medium">
            {formData.adminName?.charAt(0)?.toUpperCase() || 'A'}
          </div>
          <div>
            <div className="text-white font-medium">
              {formData.adminName || 'Admin Name'}
            </div>
            <div className="text-gray-400 text-sm">
              {formData.email || 'admin@guc.edu.eg'}
            </div>
            <div className="text-gray-400 text-sm">
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-900/50 text-blue-400 border border-blue-700/50">
                {formData.role}
              </span>
            </div>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  )
}

export default AddUsersTable
