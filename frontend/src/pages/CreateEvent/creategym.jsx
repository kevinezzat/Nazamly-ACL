import React, { useState, useEffect } from 'react'
import { useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLocation } from 'react-router-dom'
import { Sidebar } from '../../components/EventsOffice'
import { motion } from 'framer-motion'
import GlassCard from '../../components/ui/GlassCard'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import { createGymSession } from '../../services/eventsService'
import { getGymSessionById, updateGymSession } from '../../services/gymService'


const CreateGym = () => {
  // API sessionType options: Cardio, Strength, Yoga, Pilates, CrossFit, Zumba, Spinning, Boxing, Swimming, Other
  const gymTypes = [
    'Yoga',
    'Pilates', 
    'Cross Circuit',
    'Aerobics',
    'Zumba',
    'Kick-Boxing',
  ]

  const navigate = useNavigate()
  const [activeItem, setActiveItem] = useState('create-gym')
  // Sidebar search handled inside Sidebar; no local search state needed here
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [isEditMode, setIsEditMode] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [isPast, setIsPast] = useState(false)
  const [formData, setFormData] = useState({
    date: '',
    time: '',
    duration: '',
    type: '',
    maxParticipants: ''
  })
  const location = useLocation()

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const editId = params.get('edit')
    if (!editId) {
      setIsEditMode(false)
      setEditingId(null)
      return
    }

    setIsEditMode(true)
    setEditingId(editId)

    const load = async () => {
      try {
        const res = await getGymSessionById(editId)
        if (!res || !res.success) {
          setError('Failed to load gym session for editing')
          return
        }
        // Gym session API returns the session data directly
        const ev = res.data
        // Gym sessions use 'date' field for the session date/time
        const startIso = ev.date
        const start = startIso ? new Date(startIso) : null
        if (start && !isNaN(start.getTime()) && start < new Date()) {
          setIsPast(true)
          setError('This gym session has already started and cannot be edited.')
        } else {
          setIsPast(false)
          const toDateInput = (iso) => {
            try {
              if (!iso) return ''
              const d = new Date(iso)
              if (isNaN(d.getTime())) return ''
              return d.toISOString().slice(0,10)
            } catch { return '' }
          }
          const toTimeInput = (iso) => {
            try {
              if (!iso) return ''
              const d = new Date(iso)
              if (isNaN(d.getTime())) return ''
              return d.toISOString().slice(11,16)
            } catch { return '' }
          }

          // Normalize type to match select options (capitalize)
          const normalizeType = (raw) => {
            if (!raw) return ''
            const s = String(raw).toLowerCase()
            const match = gymTypes.find(t => t.toLowerCase() === s)
            if (match) return match
            // fallback: title-case the raw value
            return raw.charAt(0).toUpperCase() + raw.slice(1)
          }

          setFormData({
            date: toDateInput(startIso),
            time: toTimeInput(startIso),
            duration: ev.durationMinutes || '',
            type: normalizeType(ev.type || ''),
            maxParticipants: ev.maxParticipants || ''
          })
        }
      } catch (err) {
        setError('Failed to load gym session for editing')
      }
    }

    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search])



  const handleSidebarSelect = (item) => {
    console.log('Selected item:', item)
    setActiveItem(item.id)
    if (!item) return
    const path = mapItemIdToPath(item.id)
    if (path) navigate(path)
  }

  const handleSearch = (query) => {
    console.log('Search query (no-op in create):', query)
  }

  const mapItemIdToPath = (id) => {
    switch (id) {
      case 'create-bazaar': return '/eventsoffice/createbazaar'
      case 'create-trip': return '/eventsoffice/createtrip'
      case 'create-conference': return '/eventsoffice/createconference'
      case 'create-gym': return '/eventsoffice/creategym'
      case 'bazaars': return '/eventsoffice?tab=bazaars'
      case 'trips': return '/eventsoffice?tab=trips'
      case 'conferences': return '/eventsoffice?tab=conferences'
      case 'gym-session': return '/eventsoffice?tab=gym'
      case 'all-events': return '/eventsoffice?tab=all-events'
      case 'workshops': return '/eventsoffice?tab=workshops'
      case 'booths': return '/eventsoffice?tab=booths'
      case 'requests': return '/eventsoffice?tab=requests'
      case 'dashboard': return '/eventsoffice'
      default: return null
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError('')

    try {
      // Combine date and time for API format (ISO 8601)
      const isoDateTime = new Date(`${formData.date}T${formData.time}`).toISOString()

      // Prepare data according to backend validators (createGymSessionSchema)
      // Expected keys: date (ISO), durationMinutes (int), type (enum, lowercase), maxParticipants (int, optional)
      const normalizedType = (formData.type || '').toLowerCase()
      const gymSessionData = {
        date: isoDateTime,
        durationMinutes: parseInt(formData.duration),
        type: normalizedType,
        maxParticipants: parseInt(formData.maxParticipants)
      }

      console.log('Sending gym session data:', gymSessionData)
      let result
      if (isEditMode && editingId && !isPast) {
        // Update existing gym session - only allowed fields per server validator
        const updatePayload = {}
        if (formData.date && formData.time) updatePayload.date = isoDateTime
        if (formData.duration) updatePayload.durationMinutes = parseInt(formData.duration)

        result = await updateGymSession(editingId, updatePayload)
        if (result.success) {
          console.log('Gym session updated successfully:', result.data)
          navigate('/eventsoffice', {
            state: {
              activeItem: 'gym-session',
              message: 'Gym session updated successfully!'
            }
          })
        } else {
          console.error('Failed to update gym session:', result)
          setError(result.error || result.message || 'Failed to update gym session')
        }
      } else {
        result = await createGymSession(gymSessionData)
        if (result.success) {
          console.log('Gym session created successfully:', result.data)
          // Navigate to Events Office dashboard with success message
          navigate('/eventsoffice', { 
            state: { 
              activeItem: 'gym-session',
              message: 'Gym session created successfully!' 
            } 
          })
        } else {
          console.error('Failed to create gym session:', result.error)
          setError(result.error)
        }
      }
    } catch (err) {
      console.error('Unexpected error:', err)
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleFormCancel = () => {
    // Navigate back to Events Office
    window.location.href = '/eventsoffice'
    console.log('Gym session creation cancelled')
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
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-theme-text">{isEditMode ? 'Update Gym Session' : 'Create New Gym Session'}</h1>
                <p className="text-theme-muted mt-1">Schedule a fitness session for students</p>
                {isEditMode && (
                  <div className="text-sm text-yellow-300 mt-2">Only Date, Time and Duration are editable.</div>
                )}
              </div>
            </div>

            {/* Create Gym Session Form */}
            <GlassCard className="p-8">
              {error && (
                <div className="mb-6 p-4 bg-red-500/20 border border-red-500/30 rounded-xl">
                  <p className="text-red-300 text-sm">{error}</p>
                </div>
              )}
              <form onSubmit={handleFormSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Date */}
                  <div>
                    <label className="block text-theme-text font-medium mb-2">
                      Date *
                    </label>
                    <Input
                      type="date"
                      name="date"
                      value={formData.date}
                      onChange={handleInputChange}
                      required
                      className="w-full"
                    />
                  </div>

                  {/* Time */}
                  <div>
                    <label className="block text-theme-text font-medium mb-2">
                      Time *
                    </label>
                    <Input
                      type="time"
                      name="time"
                      value={formData.time}
                      onChange={handleInputChange}
                      required
                      className="w-full"
                    />
                  </div>

                  {/* Duration */}
                  <div>
                    <label className="block text-theme-text font-medium mb-2">
                      Duration (minutes) *
                    </label>
                    <Input
                      type="number"
                      name="duration"
                      value={formData.duration}
                      onChange={handleInputChange}
                      placeholder="e.g. 60"
                      min="15"
                      max="180"
                      required
                      className="w-full"
                      // duration remains editable in edit mode
                      disabled={false}
                    />
                  </div>

                  {/* Max Participants */}
                  <div>
                    <label className="block text-theme-text font-medium mb-2">
                      Max Number of Participants *
                    </label>
                    <Input
                      type="number"
                      name="maxParticipants"
                      value={formData.maxParticipants}
                      onChange={handleInputChange}
                      placeholder="e.g. 20"
                      min="1"
                      max="50"
                      required
                      className="w-full"
                      // maxParticipants is not editable in update mode
                      disabled={isEditMode}
                    />
                  </div>

                  {/* Type */}
                  <div className="md:col-span-2">
                    <label className="block text-theme-text font-medium mb-2">
                      Type *
                    </label>
                    <select
                      name="type"
                      value={formData.type}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 bg-theme-input backdrop-blur-md border border-theme-border rounded-xl text-[var(--input-text)] placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      required
                      // type is not editable in update mode
                      disabled={isEditMode}
                    >
                      <option value="" className="bg-theme-card text-[var(--input-text)]">Select gym session type</option>
                      {gymTypes.map(type => (
                        <option key={type} value={type} className="bg-theme-card text-[var(--input-text)]">
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Location removed per requirement; backend will receive a fixed default */}
                </div>

                {/* Form Actions */}
                <div className="flex items-center justify-end gap-4 pt-6 border-t border-theme-border">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleFormCancel}
                    className="px-6 py-2"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    className="px-8 py-2"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (isEditMode ? 'Confirming...' : 'Creating...') : (isEditMode ? 'Confirm Edit' : 'Create Gym Session')}
                  </Button>
                </div>
              </form>
            </GlassCard>
          </motion.div>
        </div>
      </main>
    </div>
  )
}

export default CreateGym