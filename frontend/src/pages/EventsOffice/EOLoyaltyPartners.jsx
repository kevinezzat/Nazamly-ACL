import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Sidebar } from '../../components/EventsOffice'
import LoyaltyPartnersList from '../../components/Loyalty/LoyaltyPartnersList'

const EOLoyaltyPartners = () => {
  const navigate = useNavigate()

  const handleSidebarSelect = (item) => {
    if (item.id === 'create-bazaar') navigate('/eventsoffice/createbazaar')
    else if (item.id === 'create-trip') navigate('/eventsoffice/createtrip')
    else if (item.id === 'create-conference') navigate('/eventsoffice/createconference')
    else if (item.id === 'create-gym') navigate('/eventsoffice/creategym')
    else if (item.id === 'create-poll') navigate('/eventsoffice/createpoll')
    else if (item.id === 'Events') navigate('/eventsoffice/events')
    else if (item.id === 'dashboard') navigate('/eventsoffice')
    else if (item.id === 'gym-session') navigate('/eventsoffice/gym')
    else if (item.id === 'polls') navigate('/eventsoffice/polls')
    else if (item.id === 'loyalty-partners') navigate('/eventsoffice/loyalty-partners')
    else if (item.id === 'requests-workshops') navigate('/eventsoffice/requests')
    else if (item.id === 'requests-bazaars') navigate('/eventsoffice/bazaars')
    else if (item.id === 'requests-booths') navigate('/eventsoffice/booths')
    else if (item.id === 'reports-attendees') navigate('/eventsoffice/reports')
    else if (item.id === 'reports-sales') navigate('/eventsoffice/sales-report')
  }

  return (
    <div className="min-h-screen flex transition-colors duration-300" style={{ backgroundColor: 'var(--bg-main)' }}>
      <Sidebar activeId="loyalty-partners" onSelect={handleSidebarSelect} />
      <main className="flex-1 p-8 overflow-y-auto">
            <h1 className="text-3xl font-bold mb-6" style={{ color: 'var(--text-main)' }}>Loyalty Partners</h1>
            <LoyaltyPartnersList />
      </main>
    </div>
  )
}

export default EOLoyaltyPartners
