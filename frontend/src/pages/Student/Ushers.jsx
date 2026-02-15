import React, { useEffect, useState } from 'react'
import GlassCard from '../../components/ui/GlassCard'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import { CalendarIcon, UserGroupIcon } from '@heroicons/react/24/outline'
import { getUsheringForms, applyForUshering } from '../../services/usheringService'
import useAuth from '../../hooks/useAuth'

const UshersForStudent = () => {
  const [forms, setForms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [applyState, setApplyState] = useState({})
  const [expandedFormId, setExpandedFormId] = useState(null)
  const [appliedMap, setAppliedMap] = useState({})
  const { user } = useAuth()

  useEffect(() => {
    const fetchOpenForms = async () => {
      try {
        setLoading(true)
        setError('')
        const res = await getUsheringForms({ upcoming: true, status: 'open' })
        if (res.success) {
          const data = Array.isArray(res.data) ? res.data : []
          // Only show forms with signup open and deadline not passed
          const open = data.filter(f => f.isSignupOpen && new Date(f.signupDeadline) >= new Date())
          setForms(open)
        } else {
          setError(res.message || 'Failed to load ushering opportunities')
        }
      } catch (err) {
        setError('Failed to load ushering opportunities')
      } finally {
        setLoading(false)
      }
    }
    fetchOpenForms()
  }, [])

  const formatDate = (dateString) => {
    if (!dateString) return '—'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    })
  }

  const onFieldChange = (formId, field, value) => {
    setApplyState(prev => ({
      ...prev,
      [formId]: { ...(prev[formId] || {}), [field]: value }
    }))
  }

  const handleApply = async (form) => {
    const state = applyState[form._id] || {}
    const team = state.selectedTeam || ''
    
    const firstName = (state.firstName ?? (user?.firstName ?? '')).trim()
    const lastName = (state.lastName ?? (user?.lastName ?? '')).trim()
    const email = (state.email ?? (user?.email ?? '')).trim()
    const phoneNumber = (state.phoneNumber ?? (user?.phoneNumber ?? '')).trim()
    const emergencyContact = (state.emergencyContact ?? '').trim()
    if (!team.trim()) {
      setError('Please select a team before applying')
      setTimeout(() => setError(''), 2500)
      return
    }
    if (!firstName || !lastName) {
      setError('First name and last name are required')
      setTimeout(() => setError(''), 2500)
      return
    }
    if (!phoneNumber) {
      setError('Phone number is required')
      setTimeout(() => setError(''), 2500)
      return
    }
    if (!emergencyContact) {
      setError('Emergency contact is required')
      setTimeout(() => setError(''), 2500)
      return
    }
    try {
      setError('')
      const res = await applyForUshering(form._id, { selectedTeam: team, firstName, lastName, email, phoneNumber, emergencyContact })
      if (res.success) {
        // Optimistically reflect application count
        setForms(prev => prev.map(f => f._id === form._id ? { ...f, totalApplications: (f.totalApplications || 0) + 1 } : f))
        setApplyState(prev => ({ ...prev, [form._id]: { selectedTeam: '', firstName, lastName, email, phoneNumber, emergencyContact } }))
        setAppliedMap(prev => ({ ...prev, [form._id]: true }))
        setExpandedFormId(null)
      } else {
        setError(res.message || 'Failed to apply for this ushering opportunity')
        setTimeout(() => setError(''), 3000)
      }
    } catch (err) {
      setError('Failed to apply for this ushering opportunity')
      setTimeout(() => setError(''), 3000)
    }
  }

  return (
    <div className="min-h-screen bg-theme-bg">
      <div className="max-w-4xl mx-auto p-6">
        <h1 className="text-3xl font-bold text-theme-text">Ushering</h1>
        <p className="text-theme-muted mt-1">Browse events needing ushers and apply</p>

        {error && (
          <div className="mt-4 bg-red-500/20 border border-red-500/30 text-black px-4 py-3 rounded-xl">{error}</div>
        )}

        <GlassCard className="mt-6">
          {loading ? (
            <div className="p-8 text-theme-muted">Loading opportunities...</div>
          ) : forms.length === 0 ? (
            <div className="p-8 text-theme-muted">No open ushering opportunities right now.</div>
          ) : (
            <div className="space-y-4">
              {forms.map(form => {
                const isExpanded = expandedFormId === form._id
                return (
                  <GlassCard key={form._id} className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-lg font-semibold text-theme-text">{form.event?.name || 'Event'}</div>
                        <div className="text-sm text-theme-muted">{form.event?.type || form.event?.eventType || 'Event'}</div>
                        <div className="mt-2 flex items-center gap-2 text-sm text-theme-text">
                          <CalendarIcon className="w-4 h-4 text-theme-muted" />
                          <span>Registration Deadline: {formatDate(form.signupDeadline)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {!isExpanded && (
                          appliedMap[form._id] ? (
                            <Button variant="primary" disabled className="bg-green-600 hover:bg-green-600 cursor-not-allowed">Applied</Button>
                          ) : (
                            <Button variant="primary" onClick={() => setExpandedFormId(form._id)}>Apply</Button>
                          )
                        )}
                        {isExpanded && (
                          <Button variant="outline" onClick={() => setExpandedFormId(null)}>Cancel</Button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Row: Selected Team | Emergency Contact */}
                        <div>
                          <label className="block text-theme-text text-sm mb-2">Selected Team</label>
                          <select
                            value={(applyState[form._id]?.selectedTeam) || ''}
                            onChange={(e) => onFieldChange(form._id, 'selectedTeam', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-theme-text focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          >
                            <option value="">Select a team</option>
                            {(form.teams || []).map(t => (
                              <option key={t._id || t.name} value={t.name}>{t.name}</option>
                            ))}
                          </select>
                          {(() => {
                            const sel = (applyState[form._id]?.selectedTeam) || ''
                            const teamObj = (form.teams || []).find(t => t.name === sel)
                            return sel && teamObj?.description ? (
                              <div className="mt-2 ml-4 text-xs text-theme-muted opacity-60">
                           
                                {teamObj.description}
                              </div>
                            ) : null
                          })()}
                        </div>
                        <div>
                          <label className="block text-theme-text text-sm mb-2">Emergency Contact</label>
                          <Input
                            type="tel"
                            value={(applyState[form._id]?.emergencyContact) || ''}
                            onChange={(e) => onFieldChange(form._id, 'emergencyContact', e.target.value)}
                            placeholder="+20 100 111 2222"
                            className="w-full"
                          />
                        </div>

                        {/* Row: First Name | Last Name */}
                        <div>
                          <label className="block text-theme-text text-sm mb-2">First Name</label>
                          <Input
                            type="text"
                            value={(applyState[form._id]?.firstName) ?? (user?.firstName || '')}
                            onChange={(e) => onFieldChange(form._id, 'firstName', e.target.value)}
                            placeholder="First name"
                            className="w-full"
                          />
                        </div>
                        <div>
                          <label className="block text-theme-text text-sm mb-2">Last Name</label>
                          <Input
                            type="text"
                            value={(applyState[form._id]?.lastName) ?? (user?.lastName || '')}
                            onChange={(e) => onFieldChange(form._id, 'lastName', e.target.value)}
                            placeholder="Last name"
                            className="w-full"
                          />
                        </div>

                        {/* Row: Email | Phone Number */}
                        <div>
                          <label className="block text-theme-text text-sm mb-2">Email</label>
                          <Input
                            type="email"
                            value={(applyState[form._id]?.email) ?? (user?.email || '')}
                            onChange={(e) => onFieldChange(form._id, 'email', e.target.value)}
                            placeholder="example@student.guc.edu.eg"
                            className="w-full"
                          />
                        </div>
                        <div>
                          <label className="block text-theme-text text-sm mb-2">Phone Number</label>
                          <Input
                            type="tel"
                            value={(applyState[form._id]?.phoneNumber) ?? (user?.phoneNumber || '')}
                            onChange={(e) => onFieldChange(form._id, 'phoneNumber', e.target.value)}
                            placeholder="+20 123 456 7890"
                            className="w-full"
                          />
                        </div>
                      </div>
                    )}

                    {isExpanded && (
                      <div className="mt-4 flex justify-end">
                        <Button variant="primary" onClick={() => handleApply(form)} className="px-6">Submit Application</Button>
                      </div>
                    )}
                  </GlassCard>
                )
              })}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  )
}

export default UshersForStudent