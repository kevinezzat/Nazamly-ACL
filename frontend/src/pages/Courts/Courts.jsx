import React, { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { fetchCourts } from '../../services/courtsService'
import './Courts.css'
import EventCard from '../../components/RegisteredEvents/EventCard'
import CourtSlotCard from '../../components/Courts/CourtSlotCard'

// helper: combine a date (year/month/day) with time from a template ISO string
const combineDateWithTime = (date, isoTimeStr) => {
  const t = new Date(isoTimeStr)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), t.getHours(), t.getMinutes(), t.getSeconds())
}

// generate next `count` upcoming slots using templates array (templates are objects with startsAt/endsAt)
const generateUpcomingSlots = (templates = [], count = 5) => {
  const now = new Date()
  const results = []
  if (!templates || templates.length === 0) return results

  let dayOffset = 0
  // iterate days forward until we collect `count` slots or reach a year limit
  while (results.length < count && dayOffset < 365) {
    const day = new Date()
    day.setDate(day.getDate() + dayOffset)

    for (let i = 0; i < templates.length && results.length < count; i++) {
      const tpl = templates[i]
      const candidateStart = combineDateWithTime(day, tpl.startsAt)
      const candidateEnd = combineDateWithTime(day, tpl.endsAt)
      // if end is earlier than start (template spans midnight) add a day to end
      if (candidateEnd <= candidateStart) candidateEnd.setDate(candidateEnd.getDate() + 1)
      if (candidateStart >= now) {
        results.push({ startsAt: candidateStart.toISOString(), endsAt: candidateEnd.toISOString() })
      }
    }

    dayOffset++
  }

  return results
}

export default function Courts(){
  const navigate = useNavigate()
  const [courts, setCourts] = useState([])
  const [loading, setLoading] = useState(false)
  // Initialize with local date to avoid timezone issues (yesterday's date)
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })

  useEffect(() => {
    setLoading(true)
    fetchCourts().then(res => {
      if(res?.success) setCourts(res.data || [])
    }).finally(() => setLoading(false))
  }, [])

  return (
    <div className="courts-page">
      {/* Hero header to match Gym Schedule styling */}
      <section className="courts-hero">
        <div className="courts-hero__inner">
            <h1 className="text-var font-brand">Campus courts</h1>
          <p className="muted">View all courts and their available dates and times.</p>
        </div>
      </section>

      <div className="container">
        <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
          <button 
            onClick={() => navigate('/courts/matchmaking')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-sm hover:shadow-md flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
            </svg>
            Find a Match Partner
          </button>

          <div className="flex items-center gap-3 bg-white dark:bg-slate-800 p-3 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:shadow-md hover:border-indigo-300 transition-all duration-200">
            <label htmlFor="court-date" className="text-sm font-medium text-slate-700 dark:text-slate-200">Select Date:</label>
            <input 
              type="date" 
              id="court-date"
              value={selectedDate}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent border-none focus:ring-0 text-slate-900 dark:text-white font-brand dark:[color-scheme:dark] [color-scheme:light]"
            />
          </div>
        </div>

        {loading && <div className="muted">Loading courts...</div>}

        <div className="courts-grid">
          {useMemo(() => {
            return courts.map((c) => {
              const upcoming = generateUpcomingSlots(c.availability, 5)
              const first = upcoming[0]
              return {
                id: c.id,
                name: c.name,
                title: c.name,
                type: c.type,
                location: c.location,
                // Force the card to display the selected date
                startsAt: selectedDate,
                endsAt: first ? first.endsAt : (c.availability && c.availability[0] ? c.availability[0].endsAt : undefined),
                imageUrl: c.imageUrl,
                description: `Court: ${c.type}`,
                raw: { ...c, availability: upcoming },
              }
            }).map((e) => (
              <CourtCard key={e.id} courtEvent={e} selectedDate={selectedDate} />
            ))
          }, [courts, selectedDate])}
        </div>
      </div>
    </div>
  )
}

// small inline court card wrapper that uses EventCard and shows timings on demand
function CourtCard({ courtEvent, selectedDate }){
  const [isModalOpen, setIsModalOpen] = useState(false)
  const c = courtEvent.raw
  
  return (
    <>
      <div className="court-item pb-6">
        <EventCard 
          event={courtEvent} 
          onClick={() => setIsModalOpen(true)} 
          showFavorite={false} 
          showDetails={false} 
        />
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <CourtSlotsModal 
            court={c} 
            date={selectedDate} 
            onClose={() => setIsModalOpen(false)} 
          />
        )}
      </AnimatePresence>
    </>
  )
}

function CourtSlotsModal({ court, date, onClose }) {
  // Close on escape key
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />

      {/* Modal Content */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-md bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{court.name}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Available Slots for {date}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
          <CourtSlotCard court={court} date={date} embedded={true} />
        </div>
      </motion.div>
    </div>
  );
}
