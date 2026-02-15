import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sidebar } from '../../components/EventsOffice'
import { motion } from 'framer-motion'
import GlassCard from '../../components/ui/GlassCard'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import { CalendarIcon, CurrencyDollarIcon, UsersIcon, PhotoIcon } from '@heroicons/react/24/outline'
import { createTrip, getEventById, updateEvent, uploadHeroImage } from '../../services/eventsService'
import { useLocation } from 'react-router-dom'

const CreateTrip = () => {
  const navigate = useNavigate()
  const [activeItem, setActiveItem] = useState('create-trip')
  // Sidebar search is handled by Sidebar; no local search state needed here
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [requireUshers, setRequireUshers] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [isPast, setIsPast] = useState(false)
  const [heroImageFile, setHeroImageFile] = useState(null)
  const location = useLocation()

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const editId = params.get('edit')
    if (!editId) {
      setIsEditMode(false)
      setEditingId(null)
      return
    }

    // enter edit mode and fetch event
    setIsEditMode(true)
    setEditingId(editId)

    const load = async () => {
      try {
        const res = await getEventById(editId)
        if (!res || !res.success) {
          setError('Failed to load event for editing')
          return
        }
        // Normalize nested API shapes: { message, data: { ... } }
        const ev = (res.data && res.data.data) ? res.data.data : (res.data || res)
        // Determine if start date is in the past
        const start = new Date(ev.startDate || ev.startsAt || ev.start)
        if (!isNaN(start.getTime()) && start < new Date()) {
          setIsPast(true)
          setError('This trip has already started and cannot be edited.')
        } else {
          setIsPast(false)
          // Prefill form fields
          setFormData({
            tripName: ev.name || ev.title || '',
            location: ev.location || ev.venue || '',
            price: ev.price || '',
            startDate: ev.startDate ? ev.startDate.split('T')[0] : (ev.startsAt ? new Date(ev.startsAt).toISOString().slice(0,10) : ''),
            startTime: ev.startDate ? new Date(ev.startDate).toISOString().slice(11,16) : (ev.startsAt ? new Date(ev.startsAt).toISOString().slice(11,16) : ''),
            endDate: ev.endDate ? ev.endDate.split('T')[0] : (ev.endsAt ? new Date(ev.endsAt).toISOString().slice(0,10) : ''),
            endTime: ev.endDate ? new Date(ev.endDate).toISOString().slice(11,16) : (ev.endsAt ? new Date(ev.endsAt).toISOString().slice(11,16) : ''),
            shortDescription: ev.description || '',
            capacity: ev.capacity || ev.maxParticipants || '',
            registrationDeadline: ev.registrationDeadline ? ev.registrationDeadline.slice(0,16) : ''
            , restrictedTo: Array.isArray(ev.restrictedTo) ? ev.restrictedTo.slice() : []
          })
        }
      } catch (err) {
        console.error('Failed to load event for editing', err)
        setError('Failed to load event for editing')
      }
    }

    load()
  }, [location.search])
  const [formData, setFormData] = useState({
    tripName: '',
    location: '',
    price: '',
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    shortDescription: '',
    capacity: '',
    registrationDeadline: ''
  , restrictedTo: []
  })

  const handleSidebarSelect = (item) => {
    console.log('Selected item:', item)
    setActiveItem(item.id)
    if (!item) return
    const path = mapItemIdToPath(item.id)
    if (path) navigate(path)
  }

  const handleSearch = (query) => {
    // no-op in create page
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
      const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`).toISOString()
      const endDateTime = new Date(`${formData.endDate}T${formData.endTime}`).toISOString()

      // Prepare data according to API.md trip endpoint requirements
      const tripData = {
        name: formData.tripName,
        description: formData.shortDescription,
        location: formData.location,
        startDate: startDateTime,
        endDate: endDateTime,
        price: parseFloat(formData.price), // Required for trips
        capacity: formData.capacity ? parseInt(formData.capacity) : null, // Optional
        restrictedTo: Array.isArray(formData.restrictedTo) ? formData.restrictedTo : []
      }

      console.log('Sending trip data:', tripData)
      let result
      if (isEditMode && editingId && !isPast) {
        // Update existing trip
        result = await updateEvent(editingId, tripData)
        if (result.success) {
          console.log('Trip updated successfully:', result.data)
          if (heroImageFile) {
            await uploadHeroImage(editingId, heroImageFile)
          }
          // After update, return to Events Office trips tab
          navigate('/eventsoffice', {
            state: {
              activeItem: 'trips',
              message: 'Trip updated successfully!'
            }
          })
        } else {
          console.error('Failed to update trip:', result)
          setError(result.error || result.message || 'Failed to update trip')
        }
      } else {
        // Create new trip
        result = await createTrip(tripData)
        if (result.success) {
          console.log('Trip created successfully:', result.data)
          // Handle different response structures: direct object, nested in data, or nested in event
          const newEventId = result.data._id || result.data.event?._id || (result.data.data && result.data.data._id)
          
          if (heroImageFile && newEventId) {
            await uploadHeroImage(newEventId, heroImageFile)
          }
          // If ushers are required, redirect to ushers setup page with eventId
          if (requireUshers && newEventId) {
            navigate(`/eventsoffice/ushers-setup?eventId=${newEventId}`, {
              state: { fromCreate: true }
            })
          } else {
            // Otherwise, return to Events Office trips tab
            navigate('/eventsoffice', { 
              state: { 
                activeItem: 'trips',
                message: 'Trip created successfully!' 
              } 
            })
          }
        } else {
          console.error('Failed to create trip:', result)
          setError(result.error || result.message || 'Failed to create trip')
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
    navigate('/eventsoffice')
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
                <h1 className="text-3xl font-bold text-theme-text">{isEditMode ? 'Update Trip' : 'Create New Trip'}</h1>
                <p className="text-theme-muted mt-1">Set up a new trip event</p>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/20 border border-red-500/30 text-red-100 px-4 py-3 rounded-xl">
                {error}
              </div>
            )}

            {/* Create Trip Form */}
            <GlassCard className="p-8">
              <form onSubmit={handleFormSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Hero Image Upload */}
                  <div className="md:col-span-2">
                    <label className="block text-theme-text font-medium mb-2">
                      Hero Image (Optional)
                    </label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setHeroImageFile(e.target.files[0])}
                        className="w-full px-4 py-3 bg-theme-input backdrop-blur-md border border-theme-border rounded-xl text-[var(--input-text)] placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
                      />
                      <PhotoIcon className="absolute right-3 top-3.5 w-5 h-5 text-gray-500 pointer-events-none" />
                    </div>
                    <p className="text-theme-muted text-xs mt-1">
                      Upload a cover image for the trip card and details page.
                    </p>
                  </div>

                  {/* Trip Name */}
                  <div className="md:col-span-2">
                    <label className="block text-theme-text font-medium mb-2">
                      Trip Name *
                    </label>
                    <Input
                      type="text"
                      name="tripName"
                      value={formData.tripName}
                      onChange={handleInputChange}
                      placeholder="Enter trip name"
                      required
                      className="w-full"
                    />
                  </div>

                  {/* Location */}
                  <div>
                    <label className="block text-theme-text font-medium mb-2">
                      Location *
                    </label>
                    <Input
                      type="text"
                      name="location"
                      value={formData.location}
                      onChange={handleInputChange}
                      placeholder="Enter trip destination"
                      required
                      className="w-full"
                    />
                  </div>

                  {/* Price */}
                  <div>
                    <label className="block text-theme-text font-medium mb-2">
                      Price *
                    </label>
                    <div className="relative">
                      <CurrencyDollarIcon className="absolute left-3 top-3.5 w-5 h-5 text-gray-500 pointer-events-none z-10" />
                      <Input
                        type="number"
                        name="price"
                        value={formData.price}
                        onChange={handleInputChange}
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        required
                        className="w-full pl-10"
                      />
                    </div>
                  </div>

                  {/* Start Date */}
                  <div>
                    <label className="block text-theme-text font-medium mb-2">
                      Start Date *
                    </label>
                    <Input
                      type="date"
                      name="startDate"
                      value={formData.startDate}
                      onChange={handleInputChange}
                      required
                      className="w-full"
                    />
                  </div>

                  {/* Start Time */}
                  <div>
                    <label className="block text-theme-text font-medium mb-2">
                      Start Time *
                    </label>
                    <Input
                      type="time"
                      name="startTime"
                      value={formData.startTime}
                      onChange={handleInputChange}
                      required
                      className="w-full"
                    />
                  </div>

                  {/* End Date */}
                  <div>
                    <label className="block text-theme-text font-medium mb-2">
                      End Date *
                    </label>
                    <Input
                      type="date"
                      name="endDate"
                      value={formData.endDate}
                      onChange={handleInputChange}
                      required
                      className="w-full"
                    />
                  </div>

                  {/* End Time */}
                  <div>
                    <label className="block text-theme-text font-medium mb-2">
                      End Time *
                    </label>
                    <Input
                      type="time"
                      name="endTime"
                      value={formData.endTime}
                      onChange={handleInputChange}
                      required
                      className="w-full"
                    />
                  </div>

                  {/* Capacity */}
                  <div>
                    <label className="block text-theme-text font-medium mb-2">
                      Capacity *
                    </label>
                    <div className="relative">
                      <UsersIcon className="absolute left-3 top-3.5 w-5 h-5 text-gray-500 pointer-events-none z-10" />
                      <Input
                        type="number"
                        name="capacity"
                        value={formData.capacity}
                        onChange={handleInputChange}
                        placeholder="Number of participants"
                        min="1"
                        required
                        className="w-full pl-10"
                      />
                    </div>
                  </div>

                  {/* Registration Deadline */}
                  <div>
                    <label className="block text-theme-text font-medium mb-2">
                      Registration Deadline *
                    </label>
                    <Input
                      type="datetime-local"
                      name="registrationDeadline"
                      value={formData.registrationDeadline}
                      onChange={handleInputChange}
                      required
                      className="w-full"
                    />
                  </div>

                  {/* Short Description */}
                  <div className="md:col-span-2">
                    <label className="block text-theme-text font-medium mb-2">
                      Short Description *
                    </label>
                    <textarea
                      name="shortDescription"
                      value={formData.shortDescription}
                      onChange={handleInputChange}
                      placeholder="Enter a brief description of the trip"
                      required
                      rows="4"
                      className="w-full px-4 py-3 bg-theme-input backdrop-blur-md border border-theme-border rounded-xl text-[var(--input-text)] placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-vertical"
                    />
                  </div>
                </div>

                {/* Access restrictions */}
                <div className="md:col-span-2">
                  <label className="block text-black font-medium mb-2">Restrict access to (optional)</label>
                  <div className="flex flex-wrap gap-2">
                    {['Student','Staff','TA','Professor'].map(role => (
                      <label key={role} className="inline-flex items-center space-x-2 bg-white px-3 py-1 rounded border border-gray-300">
                        <input type="checkbox" className="form-checkbox h-4 w-4" checked={Array.isArray(formData.restrictedTo) && formData.restrictedTo.includes(role)} onChange={() => setFormData(fd => {
                          const cur = Array.isArray(fd.restrictedTo) ? fd.restrictedTo.slice() : []
                          const idx = cur.indexOf(role)
                          if (idx === -1) cur.push(role); else cur.splice(idx,1)
                          return { ...fd, restrictedTo: cur }
                        })} />
                        <span className="text-sm text-black">{role}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Require Ushers Toggle */}
                <div className="md:col-span-2">
                  <label className="block text-theme-text font-medium mb-2">Require Ushers</label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setRequireUshers(v => !v)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${requireUshers ? 'bg-indigo-600' : 'bg-slate-400'}`}
                      aria-pressed={requireUshers}
                      aria-label="Toggle require ushers"
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${requireUshers ? 'translate-x-5' : 'translate-x-1'}`}
                      />
                    </button>
                    <span className="text-sm text-theme-text">{requireUshers ? 'Ushers required ' : 'No ushers required'}</span>
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex items-center justify-end gap-4 pt-6 border-t border-theme-border">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleFormCancel}
                    className="px-6 py-2"
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    className="px-8 py-2"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (isEditMode ? 'Confirming...' : 'Creating...') : (isEditMode ? 'Confirm Edit' : 'Create Trip')}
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

export default CreateTrip
