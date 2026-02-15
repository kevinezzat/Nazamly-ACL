import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'

export default function EditWorkshopModal({ open, onClose, workshop, onSave, mode = 'edit' }){
  const [form, setForm] = useState({})
  const [errors, setErrors] = useState([])
  const [heroImageFile, setHeroImageFile] = useState(null)

  // prevent background scrolling when modal is open; restore on close/unmount
  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => { document.body.style.overflow = prev }
    }
    return undefined
  }, [open])

  useEffect(()=>{
    if(!workshop){ setForm({}); return }

    // convert ISO datetimes to datetime-local value (yyyy-mm-ddThh:mm)
    const toInput = (iso) => {
      try {
        if(!iso) return ''
        const d = new Date(iso)
        if (isNaN(d.getTime())) return ''
        const pad = (n) => String(n).padStart(2, '0')
        const yyyy = d.getFullYear()
        const mm = pad(d.getMonth()+1)
        const dd = pad(d.getDate())
        const hh = pad(d.getHours())
        const min = pad(d.getMinutes())
        return `${yyyy}-${mm}-${dd}T${hh}:${min}`
      } catch (err) { return '' }
    }

    setForm({
      title: workshop.title || workshop.name || '',
      location: workshop.location || '',
      startsAt: toInput(workshop.startsAt || workshop.startDate),
      endsAt: toInput(workshop.endsAt || workshop.endDate),
      description: workshop.description || '',
      fullAgenda: workshop.fullAgenda || workshop.agenda || '',
      facultyResponsible: workshop.facultyResponsible || workshop.faculty || '',
      participatingProfessors: workshop.participatingProfessors ? (Array.isArray(workshop.participatingProfessors) ? workshop.participatingProfessors.join(', ') : String(workshop.participatingProfessors)) : (workshop.professorName || ''),
      requirements: workshop.requirements || workshop.extraResources || '',
      // new fields for backend
      fundingSource: workshop.fundingSource || '',
      budget: workshop.budget != null ? String(workshop.budget) : '',
      price: workshop.price != null ? String(workshop.price) : '0',
      capacity: workshop.capacity != null ? String(workshop.capacity) : '',
      registrationDeadline: toInput(workshop.registrationDeadline),
    })
  },[workshop])

  if(!open) return null

  const handleChange = (k) => (e) => setForm(f => ({...f, [k]: e.target.value}))

  const validate = (f) => {
    const errs = []
    if(!f.title || !f.title.trim()) errs.push('Title is required')
    if(!f.location || !f.location.trim()) errs.push('Location is required')
    if(!f.startsAt) errs.push('Start date/time is required')
    if(!f.endsAt) errs.push('End date/time is required')
    if(f.startsAt && f.endsAt){
      const s = new Date(f.startsAt)
      const e = new Date(f.endsAt)
      if(isNaN(s.getTime()) || isNaN(e.getTime())) errs.push('Invalid start or end date')
      else if(s >= e) errs.push('Start date/time must be before end date/time')
    }
    // backend-required fields
    if(!f.fundingSource) errs.push('Funding source is required')
    if(!f.budget || isNaN(Number(f.budget)) || Number(f.budget) < 0) errs.push('Budget must be a non-negative number')
    if(f.price && (isNaN(Number(f.price)) || Number(f.price) < 0)) errs.push('Price must be a non-negative number')
    if(!f.capacity || isNaN(Number(f.capacity)) || Number(f.capacity) < 1) errs.push('Capacity must be at least 1')
    if(!f.registrationDeadline) errs.push('Registration deadline is required')
    if(f.registrationDeadline && f.startsAt){
      const rd = new Date(f.registrationDeadline)
      const s = new Date(f.startsAt)
      if(!isNaN(rd.getTime()) && !isNaN(s.getTime()) && rd >= s){
        errs.push('Registration deadline must be before start date')
      }
    }
    return errs
  }

  const handleSave = () => {
    const validation = validate(form)
    if(validation.length){ setErrors(validation); return }
    const toISO = (val) => {
      if(!val) return undefined
      const d = new Date(val)
      if(isNaN(d.getTime())) return undefined
      return d.toISOString()
    }

    const updated = { ...workshop, ...form }
    updated.startsAt = toISO(form.startsAt)
    updated.endsAt = toISO(form.endsAt)
    // include new fields mapped to our service expectations
    updated.fullAgenda = form.fullAgenda || ''
    updated.facultyResponsible = form.facultyResponsible || ''
    updated.participatingProfessors = form.participatingProfessors ? form.participatingProfessors.split(',').map(s=>s.trim()).filter(Boolean) : []
    updated.requirements = form.requirements || ''
    updated.fundingSource = form.fundingSource || ''
    updated.budget = Number(form.budget)
    updated.price = Number(form.price)
    updated.capacity = Number(form.capacity)
    updated.registrationDeadline = toISO(form.registrationDeadline)
    if (updated.title) updated.name = updated.title
    onSave && onSave(updated, heroImageFile)
  }

  const modal = (
    <div className="fixed inset-0 flex items-center justify-center px-4" style={{ zIndex: 200000 }}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-lg mx-auto">
        {/* make the modal panel scrollable with a max height so long forms can scroll */}
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl max-h-[80vh] overflow-auto">
          <div className="flex items-start justify-between p-5 border-b border-gray-200 dark:border-gray-700">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{mode === 'create' ? 'Create Workshop' : 'Edit Workshop'}</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{mode === 'create' ? 'Provide details for the new workshop.' : 'Update fields and save to apply changes.'}</p>
            </div>
            <button onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300">
              ✕
            </button>
          </div>

          <div className="p-5">
            {errors && errors.length > 0 && (
              <div className="mb-3 p-3 rounded bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-200">
                <ul className="text-sm list-disc list-inside">
                  {errors.map((er, i) => <li key={i}>{er}</li>)}
                </ul>
              </div>
            )}

            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Hero Image (Optional)</label>
            <input 
              type="file" 
              accept="image/*"
              onChange={(e) => setHeroImageFile(e.target.files[0])}
              className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
            />

            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Title</label>
            <input className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none" value={form.title || ''} onChange={handleChange('title')} />

            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Location</label>
            <select className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none" value={form.location || ''} onChange={handleChange('location')}>
              <option value="">Select location</option>
              <option value="GUC Cairo">GUC Cairo</option>
              <option value="GUC Berlin">GUC Berlin</option>
            </select>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Starts At</label>
                <input type="datetime-local" className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none" value={form.startsAt || ''} onChange={handleChange('startsAt')} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ends At</label>
                <input type="datetime-local" className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none" value={form.endsAt || ''} onChange={handleChange('endsAt')} />
              </div>
            </div>

            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Short Description</label>
            <textarea className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none" value={form.description || ''} onChange={handleChange('description')} />

            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Full Agenda</label>
            <textarea className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none" value={form.fullAgenda || ''} onChange={handleChange('fullAgenda')} />

            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Faculty Responsible</label>
            <select className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none" value={form.facultyResponsible || ''} onChange={handleChange('facultyResponsible')}>
              <option value="">Select faculty</option>
              <option value="MET">MET</option>
              <option value="IET">IET</option>
              <option value="Other">Other</option>
            </select>

            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Professors Participating</label>
            <input className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none" placeholder="Comma separated names" value={form.participatingProfessors || ''} onChange={handleChange('participatingProfessors')} />

            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Requirements</label>
            <textarea className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none" value={form.requirements || ''} onChange={handleChange('requirements')} />

            {/* Backend-required fields */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Funding Source</label>
                <select className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none" value={form.fundingSource || ''} onChange={handleChange('fundingSource')}>
                  <option value="">Select source</option>
                  <option value="GUC">GUC</option>
                  <option value="External">External</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Budget</label>
                <input type="number" min="0" className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none" value={form.budget || ''} onChange={handleChange('budget')} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Price (EGP)</label>
                <input 
                  type="number" 
                  min="0" 
                  className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none" 
                  value={form.price || ''} 
                  onChange={handleChange('price')} 
                  placeholder="0 for free"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Capacity</label>
                <input type="number" min="1" className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none" value={form.capacity || ''} onChange={handleChange('capacity')} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Registration Deadline</label>
                <input type="datetime-local" className="w-full p-2 rounded-md bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white mb-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none" value={form.registrationDeadline || ''} onChange={handleChange('registrationDeadline')} />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button className="px-4 py-2 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors" onClick={onClose}>Cancel</button>
              <button className="px-4 py-2 rounded-md bg-purple-600 text-white hover:bg-purple-700 transition-colors shadow-sm" onClick={handleSave}>Save</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  return createPortal(modal, document.body)

}
