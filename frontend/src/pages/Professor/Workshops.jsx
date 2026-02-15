import React, { useEffect, useState } from 'react'
import { FaBell } from 'react-icons/fa'
import ProfessorEventCard from '../../components/Professor/ProfessorEventCard'
import WorkshopFilter from '../../components/Professor/WorkshopFilter'
import NotificationBanner from '../../components/common/NotificationBanner'
import { fetchWorkshopsForProfessor, createWorkshop, updateWorkshop, deleteEvent } from '../../services/professorService'
import { uploadHeroImage } from '../../services/eventsService'
import { getCurrentUser } from '../../services/authService'
import EditWorkshopModal from '../../components/Professor/EditWorkshopModal'
import './Workshops.css'

export default function Workshops(){
  const [loading, setLoading] = useState(false)
  const [workshops, setWorkshops] = useState([])
  const [filter, setFilter] = useState('')
  const [editing, setEditing] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)

  const [user, setUser] = useState(null)

  useEffect(()=>{
    let mounted = true
    setLoading(true)
    // Load user (for role-aware UI)
    const u = getCurrentUser()
    setUser(u)
    fetchWorkshopsForProfessor().then(data => {
      if(!mounted) return
      setWorkshops(data)
    }).catch(err => {
      console.error('fetch workshops error', err)
    }).finally(()=> mounted && setLoading(false))
    return ()=> mounted = false
  },[])

  const filtered = workshops.filter(w => w.title.toLowerCase().includes(filter.toLowerCase()))

  return (
    <div className="min-h-screen bg-page-background text-text-var">
      <main className="max-w-6xl mx-auto px-4 py-8">

        {/* Hero / Header */}
        <div className="rounded-md bg-gradient-to-r from-card-surface to-card-surface-dark p-6 mb-6 drop-shadow-md">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">My Workshops</h1>
              <p className="text-sm text-muted mt-1">Manage and review the workshops you created. Quick actions available on hover.</p>
            </div>

            <div className="flex items-center gap-3">
                  <WorkshopFilter value={filter} onChange={setFilter} />
                  <button
                    className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md shadow-md transition-colors"
                    onClick={() => { setEditing(null); setModalOpen(true); setTimeout(() => setEditing({}), 0); /* ensure form resets */ }}
                  >
                    Create Workshop
                  </button>
                </div>
          </div>
        </div>

        {loading && <div className="text-sm text-muted mb-4">Loading workshops...</div>}

        {!loading && filtered.length === 0 && (
          <div className="text-sm text-muted">No workshops found</div>
        )}

        <section>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {filtered.map(event => (
              <ProfessorEventCard
                key={event.id || event._id}
                event={event}
                onEdit={(ev) => { setEditing(ev); setModalOpen(true) }}
                onDelete={async (ev) => {
                  const ok = window.confirm(`Delete "${ev.name || ev.title || 'this workshop'}"? This cannot be undone.`)
                  if(!ok) return
                  // Only Admin/EventOffice can delete on backend; professors fallback to UI-only removal
                  if (user && (user.role === 'Admin' || user.role === 'EventOffice')) {
                    try {
                      const response = await deleteEvent(ev.id || ev._id)
                      if (response?.success) {
                        setWorkshops(list => list.filter(w => (w.id || w._id) !== (ev.id || ev._id)))
                      } else {
                        alert(response?.error || 'Delete failed. You might not have permission or the API is unavailable.')
                      }
                    } catch (e) {
                      alert(e?.message || 'Delete failed. You might not have permission or the API is unavailable.')
                    }
                  } else {
                    alert('You are not authorized to delete events. Only Admin/EventOffice can delete.')
                  }
                }}
              />
            ))}
          </div>
        </section>
      
      <EditWorkshopModal
        open={modalOpen}
        mode={editing && editing.id ? 'edit' : 'create'}
        workshop={editing}
        onClose={() => setModalOpen(false)}
        onSave={(updated, heroImageFile) => {
          // Determine create vs update based on presence of id/_id
          const isEdit = !!(updated && (updated.id || updated._id))
          const doSave = async () => {
            try {
              let savedEvent;
              if (!isEdit) {
                const result = await createWorkshop(updated)
                // Extract the actual event object from the response
                savedEvent = result.event || result.data?.event || result.data || result
                setWorkshops(list => [savedEvent, ...list])
                setEditing(savedEvent)
              } else {
                const id = updated.id || updated._id
                const result = await updateWorkshop(id, updated)
                savedEvent = result.event || result.data?.event || result.data || result
                setWorkshops(list => list.map(w => (w.id || w._id) === id ? savedEvent : w))
                setEditing(savedEvent)
              }

              if (heroImageFile && savedEvent) {
                const id = savedEvent.id || savedEvent._id
                const uploadRes = await uploadHeroImage(id, heroImageFile)
                if (uploadRes.success && uploadRes.data) {
                  // Update the list with the new image
                  setWorkshops(list => list.map(w => (w.id || w._id) === id ? { ...w, ...uploadRes.data, imageUrl: uploadRes.data.heroImage || w.imageUrl } : w))
                }
              }

              setModalOpen(false)
            } catch (e) {
              console.error('Save workshop failed', e)
              alert(e?.message || 'Save failed. API may be unavailable or validation failed. No changes were applied.')
              // Do not proceed if API is not ready; leave modal open for correction
            }
          }
          doSave()
        }}
      />
      </main>
    </div>
  )
}
