import React from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../../components/Admin/sidebarAdmin'
import LoyaltyPartnersList from '../../components/Loyalty/LoyaltyPartnersList'
import { motion } from 'framer-motion'

const AdminLoyaltyPartners = () => {
  const navigate = useNavigate()

  const handleSidebarSelect = (item) => {
    if (item.id === 'users') navigate('/admin')
    else if (item.id === 'bazaar') navigate('/admin/bazaars')
    else if (item.id === 'booths') navigate('/admin/booths')
    else if (item.id === 'events') navigate('/admin/events')
    else if (item.id === 'reports-attendees') navigate('/admin/reports')
    else if (item.id === 'reports-sales') navigate('/admin/sales-report')
    else if (item.id === 'loyalty-partners') navigate('/admin/loyalty-partners')
  }

  return (
    <div className="flex min-h-screen transition-colors duration-300" style={{ backgroundColor: 'var(--bg-main)' }}>
      <Sidebar activeId="loyalty-partners" onSelect={handleSidebarSelect} />
      <main className="flex-1 p-8 overflow-y-auto">
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            <h1 className="text-3xl font-bold" style={{ color: 'var(--text-main)' }}>Loyalty Partners</h1>
            <LoyaltyPartnersList />
        </motion.div>
      </main>
    </div>
  )
}

export default AdminLoyaltyPartners
