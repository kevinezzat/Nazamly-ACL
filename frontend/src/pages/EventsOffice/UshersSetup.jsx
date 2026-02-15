import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { Sidebar } from '../../components/EventsOffice'
import { motion } from 'framer-motion'
import GlassCard from '../../components/ui/GlassCard'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import { UserGroupIcon, PlusIcon, MinusIcon, CalendarIcon, LinkIcon, CurrencyDollarIcon } from '@heroicons/react/24/outline'
import { createUsheringForm } from '../../services/usheringService'

const UshersSetup = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const eventId = searchParams.get('eventId')
  const fromCreate = location.state?.fromCreate || false

  const [activeItem, setActiveItem] = useState('ushers-setup')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Ushers data structure
  const [usherCount, setUsherCount] = useState(1)
  const [teams, setTeams] = useState([{ name: '', description: '', calendlyLink: '' }])
  const [registrationDeadline, setRegistrationDeadline] = useState('')
  const [compensation, setCompensation] = useState('')

  useEffect(() => {
    if (!eventId) {
      setError('No event ID provided. Please create an event first.')
    }
  }, [eventId])

  const handleSidebarSelect = (item) => {
    setActiveItem(item.id)
    if (!item) return
    const path = mapItemIdToPath(item.id)
    if (path) navigate(path)
  }

  const handleSearch = (query) => {
    console.log('Search query (no-op in ushers setup):', query)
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

  const handleCountChange = (e) => {
    const value = parseInt(e.target.value) || 0
    if (value >= 1) {
      setUsherCount(value)
    } else if (e.target.value === '') {
      setUsherCount('')
    }
  }

  const handleAddTeam = () => {
    setTeams([...teams, { name: '', description: '', calendlyLink: '' }])
  }

  const handleRemoveTeam = (index) => {
    if (teams.length > 1) {
      setTeams(teams.filter((_, i) => i !== index))
    } else {
      setError('At least one team is required')
      setTimeout(() => setError(''), 3000)
    }
  }

  const handleTeamChange = (index, field, value) => {
    const updated = [...teams]
    updated[index] = { ...updated[index], [field]: value }
    setTeams(updated)
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError('')
    setSuccessMessage('')

    try {
      // Validate required fields
      const invalidTeams = teams.filter(t => !t.name.trim())
      if (invalidTeams.length > 0) {
        setError('All team names are required')
        setIsSubmitting(false)
        return
      }

      const invalidCalendlyLinks = teams.filter(t => !t.calendlyLink.trim())
      if (invalidCalendlyLinks.length > 0) {
        setError('All team Calendly links are required')
        setIsSubmitting(false)
        return
      }

      if (!registrationDeadline) {
        setError('Registration deadline is required')
        setIsSubmitting(false)
        return
      }

      if (!compensation) {
        setError('Compensation is required')
        setIsSubmitting(false)
        return
      }

      // Format the data for the API
      const formData = {
        event: eventId,
        neededUshersNumber: parseInt(usherCount),
        teams: teams.map(team => ({
          name: team.name.trim(),
          description: team.description.trim(),
          calendarLink: team.calendlyLink.trim()
        })),
        compensation: compensation.trim(),
        signupDeadline: new Date(registrationDeadline).toISOString()
      }

      console.log('Submitting ushering form with data:', formData)

      // Call the API to create the ushering form
      const response = await createUsheringForm(formData)
      
      console.log('Create ushering form response:', response)
      
      if (response.success) {
        setSuccessMessage('Ushers setup completed successfully!')
        console.log('Form created successfully:', response.data)
        
        // Redirect to Ushers page after successful submission
        setTimeout(() => {
          navigate('/eventsoffice/ushers', {
            state: {
              message: 'Ushering form created successfully!'
            }
          })
        }, 1500)
      } else {
        console.error('Failed to create form:', response.message, response.error)
        setError(response.message || 'Failed to create ushering form')
        setIsSubmitting(false)
      }

    } catch (err) {
      console.error('Unexpected error:', err)
      setError('Failed to save ushers. Please try again.')
    } finally {
      setIsSubmitting(false)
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
                <h1 className="text-3xl font-bold text-theme-text">Setup Ushers</h1>
                <p className="text-theme-muted mt-1">Assign ushers for your event</p>
              </div>
            </div>

            {/* Success Message */}
            {successMessage && (
              <div className="bg-green-500/20 border border-green-500/30 text-black px-4 py-3 rounded-xl">
                {successMessage}
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/20 border border-red-500/30 text-black px-4 py-3 rounded-xl">
                {error}
              </div>
            )}

            {/* Ushers Setup Form */}
            <GlassCard className="p-8">
              <form onSubmit={handleFormSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Usher Count */}
                  <div>
                    <label className="block text-theme-text font-medium mb-2">
                      Number of Ushers Required *
                    </label>
                    <div className="relative">
                      <UserGroupIcon className="absolute left-3 top-3.5 w-5 h-5 text-gray-500 pointer-events-none z-10" />
                      <Input
                        type="number"
                        value={usherCount}
                        onChange={handleCountChange}
                        placeholder="Number of ushers"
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
                      value={registrationDeadline}
                      onChange={(e) => setRegistrationDeadline(e.target.value)}
                      required
                      className="w-full"
                    />
                  </div>

                  {/* Compensation */}
                  <div>
                    <label className="block text-theme-text font-medium mb-2">
                      Compensation *
                    </label>
                    <div className="relative">
                      <CurrencyDollarIcon className="absolute left-3 top-3.5 w-5 h-5 text-gray-500 pointer-events-none z-10" />
                      <Input
                        type="number"
                        value={compensation}
                        onChange={(e) => setCompensation(e.target.value)}
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        required
                        className="w-full pl-10"
                      />
                    </div>
                  </div>

                  {/* Teams Section */}
                  <div className="md:col-span-2">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-xl font-semibold text-theme-text">Teams</h2>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleAddTeam}
                        className="flex items-center gap-2"
                      >
                        <PlusIcon className="w-4 h-4" />
                        Add Team
                      </Button>
                    </div>

                    <div className="space-y-4">
                      {teams.map((team, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className="relative p-6 border border-theme-border rounded-xl bg-theme-card/50"
                        >
                          {/* Remove button */}
                          {teams.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveTeam(index)}
                              className="absolute top-4 right-4 p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                              aria-label="Remove team"
                            >
                              <MinusIcon className="w-5 h-5" />
                            </button>
                          )}

                          <div className="space-y-4">
                            {/* Team Name */}
                            <div>
                              <label className="block text-theme-text font-medium mb-2">
                                Team Name *
                              </label>
                              <Input
                                type="text"
                                value={team.name}
                                onChange={(e) => handleTeamChange(index, 'name', e.target.value)}
                                placeholder="Enter team name"
                                required
                                className="w-full"
                              />
                            </div>

                            {/* Team Description */}
                            <div>
                              <label className="block text-theme-text font-medium mb-2">
                                Team Description *
                              </label>
                              <textarea
                                value={team.description}
                                onChange={(e) => handleTeamChange(index, 'description', e.target.value)}
                                placeholder="Describe the team's responsibilities, roles, and any special requirements"
                                required
                                rows="4"
                                className="w-full px-4 py-3 bg-theme-input backdrop-blur-md border border-theme-border rounded-xl text-[var(--input-text)] placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-vertical"
                              />
                            </div>

                            {/* Team Calendly Link */}
                            <div>
                              <label className="block text-theme-text font-medium mb-2">
                                Calendly Link *
                              </label>
                              <div className="relative">
                                <LinkIcon className="absolute left-3 top-3.5 w-5 h-5 text-gray-500 pointer-events-none z-10" />
                                <Input
                                  type="url"
                                  value={team.calendlyLink}
                                  onChange={(e) => handleTeamChange(index, 'calendlyLink', e.target.value)}
                                  placeholder="https://calendly.com/..."
                                  required
                                  className="w-full pl-10"
                                />
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex items-center justify-end gap-4 pt-6 border-t border-theme-border">
                  <Button
                    type="submit"
                    variant="primary"
                    className="px-8 py-2"
                    disabled={isSubmitting || !eventId}
                  >
                    {isSubmitting ? 'Saving...' : 'Create'}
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

export default UshersSetup
