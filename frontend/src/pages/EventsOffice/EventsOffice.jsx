import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Sidebar } from '../../components/EventsOffice'

const EventsOffice = () => {
	const location = useLocation()
	const [active, setActive] = useState(() => location.state?.activeItem || 'dashboard')
	// searchQuery handled inside Sidebar via onSearch callback when needed
	const navigate = useNavigate()

	const handleSidebarSelect = (item) => {
		console.log('Selected item:', item)
		setActive(item.id)
		
		// Handle navigation for create items
		if (item.id === 'create-bazaar') {
			navigate('/eventsoffice/createbazaar')
		} else if (item.id === 'create-trip') {
			navigate('/eventsoffice/createtrip')
		} else if (item.id === 'create-conference') {
			navigate('/eventsoffice/createconference')
		} else if (item.id === 'create-gym') {
			navigate('/eventsoffice/creategym')
		}
		// Non-create items should navigate to the relevant EventsOffice view/tab
		else {
			const path = mapItemIdToPath(item.id)
			if (path) {
				navigate(path)
			}
		}
	}

	function mapItemIdToPath(id) {
		switch (id) {
			case 'Events': return '/eventsoffice/events'
			case 'dashboard': return '/eventsoffice'
			case 'all-events': return '/eventsoffice?tab=all-events'
			case 'workshops': return '/eventsoffice?tab=workshops'
			case 'bazaars': return '/eventsoffice?tab=bazaars'
			case 'booths': return '/eventsoffice?tab=booths'
			case 'trips': return '/eventsoffice?tab=trips'
			case 'conferences': return '/eventsoffice?tab=conferences'
			case 'gym-session': return '/eventsoffice?tab=gym'
			case 'requests': return '/eventsoffice/requests'
			case 'loyalty-partners': return '/eventsoffice/loyalty-partners'
			default: return null
		}
	}

	useEffect(() => {
		// If navigation returned with a state specifying activeItem, apply it
		if (location.state && location.state.activeItem) {
			setActive(location.state.activeItem)
			// Clean up history state so it doesn't persist on refresh/navigation
			try {
				window.history.replaceState({}, '')
			} catch {
				// ignore
			}
		}
	}, [location.state])

	return (
		<div className="min-h-screen flex transition-colors duration-300" style={{ backgroundColor: 'var(--bg-main)' }}>
			<Sidebar 
				activeId={active} 
				onSelect={handleSidebarSelect}
			/>
		</div>
	)
}

export default EventsOffice
