import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'
import useTheme from '../../hooks/useTheme'
import logo from '../../assets/logo.png'
import lightlogo from '../../assets/lightlogo.svg'
import NotificationBanner from '../common/NotificationBanner'

import { 
	MagnifyingGlassIcon, 
	ChevronDownIcon, 
	ArrowRightOnRectangleIcon,
	HomeIcon,
	ClockIcon,
	PlusIcon,
	SunIcon,
	MoonIcon,
	UserGroupIcon
} from '@heroicons/react/20/solid'

const defaultItems = [
	{ 
		id: 'dashboard', 
		label: 'Dashboard', 
		icon: <HomeIcon className="w-5 h-5" style={{ color: '#4F4CEE' }} />, 
		textColor: '#4F4CEE',
		children: [
			{ id: 'Events', label: 'Events' },
			{ id: 'gym-session', label: 'Gym Sessions' },
			{ id: 'polls', label: 'Polls' },
			{ id: 'loyalty-partners', label: 'Loyalty Partners' },
			{ id: 'ushers', label: 'Ushers' }
			// Removed Bazaars and Booths from Dashboard; available under Requests
		]
	},
	{ 
		id: 'reports', 
		label: 'Reports',
		icon: <ClockIcon className="w-5 h-5" style={{ color: '#4F4CEE' }} />,
		textColor: '#4F4CEE',
		children: [
			{ id: 'reports-attendees', label: 'Attendees' },
			{ id: 'reports-sales', label: 'Sales' }
		]
	},
		{ 
			id: 'requests', 
			label: 'Requests',
			icon: <ClockIcon className="w-5 h-5" style={{ color: '#4F4CEE' }} />,
			textColor: '#4F4CEE',
			children: [
				{ id: 'requests-workshops', label: 'Workshops' },
				{ id: 'requests-bazaars', label: 'Bazaars' },
				{ id: 'requests-booths', label: 'Booths' },
			],
		},
	{
		id: 'create',
		label: 'Create',
		icon: (
			<div className="flex items-center">
				<PlusIcon className="w-5 h-5 text-white mr-2" />
				<span className="text-white">Create</span>
			</div>
		),
		hideLabel: true,
		children: [
			{ id: 'create-bazaar', label: 'Bazaar' },
			{ id: 'create-trip', label: 'Trip' },
			{ id: 'create-conference', label: 'Conference' },
			{ id: 'create-gym', label: 'Gym Session' },
			{ id: 'create-poll', label: 'Poll' }
		]
	}
]

/**
 * Sidebar component (clean replacement)
 * - width: w-72
 * - centered search input in the middle area
 * - background: #0B1739
 */
const LogoutButton = () => {
	const { logout } = useAuth()
	const navigate = useNavigate()

	const handleLogout = async () => {
		try {
			await logout()
		} catch (err) {
			console.error('Logout failed', err)
		} finally {
			navigate('/login')
		}
	}

	return (
		<button
			onClick={handleLogout}
			className="flex items-center justify-center px-6 py-2 text-white rounded-md transition-colors duration-150 hover:opacity-90"
			style={{ backgroundColor: '#4F4CEE', width: '180px' }}
		>
			<ArrowRightOnRectangleIcon className="w-5 h-5 mr-2" />
			<span className="font-medium">Logout</span>
		</button>
	)
}

const Sidebar = ({ items = defaultItems, activeId, onSelect, onSearch }) => {
	const location = useLocation()
	const navigate = useNavigate()
	const { theme, toggle } = useTheme()
	const [query, setQuery] = useState('')
	const [expandedItems, setExpandedItems] = useState(new Set(['dashboard'])) // Start with dashboard expanded
	// derive active from prop or route
	const [internalActive, setInternalActive] = useState(activeId || deriveActiveFromPath(location.pathname))

	useEffect(() => {
		if (activeId) {
			setInternalActive(activeId)
		} else {
			setInternalActive(deriveActiveFromPath(location.pathname))
		}
	}, [activeId, location.pathname])

	const handleChange = (e) => {
		const v = e.target.value
		setQuery(v)
		onSearch && onSearch(v)
	}



	// Compute visible items according to the current query.
	// Ordering: word matches first, then contains; within same precedence sort alphabetically.
	const getVisibleItems = () => {
		const q = query.trim().toLowerCase()
		if (!q) return items

		// Check if any word in the query matches any word in the label
		const containsWord = (label) => {
			if (!label) return false
			const labelWords = label.toLowerCase().split(/\s+/)
			const queryWords = q.split(/\s+/)
			
			// Check if any query word matches any label word
			return queryWords.some(queryWord => 
				labelWords.some(labelWord => {
					// Always match from the beginning of words (startsWith)
					return labelWord.startsWith(queryWord)
				})
			)
		}

		const results = []

		items.forEach((it) => {
			const parentMatches = containsWord(it.label)

			if (it.children) {
				// Find children that match the query
				const matchedChildren = it.children.filter((c) => containsWord(c.label))

				if (parentMatches) {
					// Parent matches: include full item; sort children alphabetically
					const sortedChildren = [...it.children].sort((a, b) => (a.label || '').localeCompare(b.label || ''))
					results.push({ item: { ...it, children: sortedChildren }, score: 0 })
				} else if (matchedChildren.length) {
					// Children match: include only matching children (sorted alphabetically)
					matchedChildren.sort((a, b) => (a.label || '').localeCompare(b.label || ''))
					// Give Dashboard higher priority than Create button
					const score = it.id === 'dashboard' ? 1 : (it.id === 'create' ? 3 : 2)
					results.push({ item: { ...it, children: matchedChildren }, score })
				}
			} else {
				if (parentMatches) {
					results.push({ item: it, score: 0 })
				}
			}
		})

		// Sort by score (parent-match before child-match) then alphabetically
		results.sort((a, b) => {
			if (a.score !== b.score) return a.score - b.score
			return (a.item.label || '').localeCompare(b.item.label || '')
		})

		return results.map(r => r.item)
	}

	const visibleItems = getVisibleItems()
	
	// Auto-expand Create button only when searching and it has matching children
	const isSearching = query.trim().length > 0
	const createItemInResults = visibleItems.some(item => item.id === 'create')
	const createItem = createItemInResults ? visibleItems.find(item => item.id === 'create') : null
	const hasMatchingChildren = createItem && createItem.children && createItem.children.length > 0
	
	const effectiveExpandedItems = (isSearching && createItemInResults && hasMatchingChildren)
		? new Set([...expandedItems, 'create'])
		: expandedItems

	const toggleExpand = (itemId) => {
		// console.log('Toggling item:', itemId) // Debug log
		setExpandedItems(prev => {
			const newSet = new Set(prev)
			if (newSet.has(itemId)) {
				newSet.delete(itemId)
			} else {
				newSet.add(itemId)
			}
			return newSet
		})
	}

	// Ensure Requests stays expanded when navigating to any of its children
	useEffect(() => {
		const p = location.pathname.toLowerCase()
		if (p.includes('/eventsoffice/requests') || p.includes('/eventsoffice/bazaars') || p.includes('/eventsoffice/booths')) {
			setExpandedItems(prev => new Set([...prev, 'requests']))
		}
	}, [location.pathname])

	// Map item id to a route when parent doesn't provide navigation handler
	function mapItemIdToPath(id) {
		switch (id) {
			case 'bazaars': return '/eventsoffice/bazaars'
			case 'booths': return '/eventsoffice/booths'
			case 'requests': return '/eventsoffice/requests'
			case 'requests-workshops': return '/eventsoffice/requests'
			case 'requests-bazaars': return '/eventsoffice/bazaars'
			case 'requests-booths': return '/eventsoffice/booths'
			case 'Events': return '/eventsoffice/events'
			case 'create-bazaar': return '/eventsoffice/createbazaar'
			case 'create-trip': return '/eventsoffice/createtrip'
			case 'create-conference': return '/eventsoffice/createconference'
			case 'create-gym': return '/eventsoffice/creategym'
			case 'create-poll': return '/eventsoffice/createpoll'
			case 'gym-session': return '/eventsoffice/gym'
			case 'polls': return '/eventsoffice/polls'
			case 'loyalty-partners': return '/eventsoffice/loyalty-partners'
			case 'ushers': return '/eventsoffice/ushers'
			case 'reports-attendees': return '/eventsoffice/reports'
			case 'reports-sales': return '/eventsoffice/sales-report'
			// keep Events (EventOffice) mapping
			case 'events': return '/eventsoffice/events'
			default: return '/eventsoffice/events' // fallback to main events page
		}
	}

	function deriveActiveFromPath(pathname) {
		if (!pathname) return 'dashboard'
		const p = pathname.toLowerCase()
		if (p.includes('/eventsoffice/events')) return 'Events'
		if (p.includes('/eventsoffice/bazaars')) return 'requests-bazaars'
		if (p.includes('/eventsoffice/booths')) return 'requests-booths'
		if (p.includes('/eventsoffice/gym')) return 'gym-session'
		if (p.includes('/eventsoffice/createbazaar')) return 'create-bazaar'
		if (p.includes('/eventsoffice/createtrip')) return 'create-trip'
		if (p.includes('/eventsoffice/createconference')) return 'create-conference'
		if (p.includes('/eventsoffice/creategym')) return 'create-gym'
		if (p.includes('/eventsoffice/createpoll')) return 'create-poll'
		if (p.includes('/eventsoffice/requests')) return 'requests-workshops'
		if (p.includes('/eventsoffice/polls')) return 'polls'
		if (p.includes('/eventsoffice/loyalty-partners')) return 'loyalty-partners'
		if (p.includes('/eventsoffice/ushers')) return 'ushers'
		if (p.includes('/eventsoffice/sales-report')) return 'reports-sales'
		if (p.includes('/eventsoffice/reports')) return 'reports-attendees'
		if (p.includes('/events')) return 'events'
		if (p.includes('/gym')) return 'gym-session'
		return 'dashboard'
	}

		return (
			<aside
				aria-label="Events office sidebar"
				className="w-72 h-screen sticky top-0 flex flex-col p-4 transition-colors duration-300 border-r"
				style={{ backgroundColor: 'var(--nav-bg)', color: 'var(--text-main)', borderColor: 'var(--border-color)' }}
			>
				{/* Top: Logo + Notification + Search */}
				<div className="flex-shrink-0">
					<div className="flex items-center justify-between pl-2 pr-4 mb-2">
						<img src={theme === 'dark' ? logo : lightlogo} alt="Logo" className="h-12 w-auto object-contain" />
						<div className="relative z-50">
							<NotificationBanner dropdownClassName="-right-16" />
						</div>
					</div>

					<div className="w-full px-2 mb-3">
						<label htmlFor="eo-search" className="sr-only">
							Search
						</label>
						<div className="relative flex justify-center">
							<div className="relative">
							<div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
								<MagnifyingGlassIcon className="w-5 h-5 opacity-60" style={{ color: 'var(--text-main)' }} />
							</div>
							<input
								id="eo-search"
								type="search"
								placeholder="Search for..."
								style={{
									width: '243.75px',
									height: '42px',
									/* match selected item highlight: bg-white/10 -> rgba(255,255,255,0.1) */
									backgroundColor: 'var(--input-bg)',
									border: '1px solid var(--border-color)',
									borderRadius: '3px',
									paddingLeft: '40px', // Increased padding to make room for the icon
									color: 'var(--text-main)',
									fontSize: '14px',
									boxShadow: '0 6px 18px rgba(0,0,0,0.1)',
								}}
								className="placeholder-opacity-60 focus:outline-none"
								value={query}
								onChange={handleChange}
							/>
						</div>
						</div>
					</div>
				</div>

				{/* Nav fills remaining space */}
				<nav className="flex-1 overflow-y-auto">
				<ul className="space-y-2 mt-6">
					{visibleItems.length === 0 ? (
						<li className="px-3 py-2 text-sm opacity-60">No results</li>
					) : (
						visibleItems.map((it) => (
							<li key={it.id}>
								<button
									type="button"
									onClick={(e) => {
										e.preventDefault()
										if (it.children) {
											toggleExpand(it.id)
										} else {
											// set local active
											setInternalActive(it.id)
											// Call parent handler if provided
											try {
												if (onSelect) onSelect(it)
											} catch (err) {
												// swallow parent errors to avoid breaking navigation
												console.error('Sidebar onSelect error', err)
											}
											// Always attempt navigation to the mapped path so clicks reliably change route
											try {
												const path = mapItemIdToPath(it.id)
												if (path) navigate(path)
											} catch (navErr) {
												console.error('Navigation error in Sidebar:', navErr)
											}
										}
									}}
									className={`flex items-center w-full text-left px-3 py-2 rounded-md transition-colors duration-150 ${
										it.id === 'create' 
											? 'justify-center font-medium gap-3' 
											: (it.id?.toLowerCase() === internalActive?.toLowerCase()) ? 'font-semibold' : 'hover:opacity-80'
									}`}
										style={it.id === 'create' 
											? { backgroundColor: '#4F4CEE', width: '180px', margin: '0 auto', color: '#FFFFFF' } 
											: { 
												backgroundColor: (it.id?.toLowerCase() === internalActive?.toLowerCase()) ? 'var(--hover-bg)' : 'transparent',
												color: it.textColor || 'var(--text-main)'
											}}
									>
										{it.icon ? <span className={it.id === 'create' ? 'w-full flex justify-center' : 'mr-3'}>{it.icon}</span> : null}
										{!it.hideLabel && <span className="truncate">{it.label}</span>}
										{it.children && (
											<ChevronDownIcon 
												className={`ml-auto w-5 h-5 transition-transform duration-200 ${
													effectiveExpandedItems.has(it.id) ? 'transform rotate-180' : ''
												}`}
												style={{ color: it.textColor || 'var(--text-main)' }}
											/>
										)}
									</button>
									{it.children && effectiveExpandedItems.has(it.id) && (
										<ul className={`mt-1 space-y-1 ${it.id === 'create' ? 'mx-auto w-[180px]' : 'ml-7 mr-2'}`}>
											{it.children.map(child => (
												<li key={child.id}>
													<button
														type="button"
														onClick={() => {
															setInternalActive(child.id)
															// Keep 'requests' section expanded when navigating its children
															if (it.id === 'requests') {
																setExpandedItems(prev => new Set([...prev, 'requests']))
															}
															try {
																if (onSelect) onSelect(child)
															} catch (err) {
																console.error('Sidebar child onSelect error', err)
															}
															try {
																const path = mapItemIdToPath(child.id)
																if (path) navigate(path)
															} catch (navErr) {
																console.error('Navigation error in Sidebar child:', navErr)
															}
														}}
														className={`flex items-center w-full px-3 py-2 transition-colors duration-150 rounded-md ${
														it.id === 'create'
															? 'hover:bg-[var(--hover-bg)] text-left'
															: (child.id?.toLowerCase() === internalActive?.toLowerCase()) 
																? 'font-semibold border-l-4 border-[#4F4CEE] text-left'
																: 'hover:opacity-80 text-left'
													}`}
														style={it.id !== 'create' ? {
															backgroundColor: (child.id?.toLowerCase() === internalActive?.toLowerCase()) ? 'var(--hover-bg)' : 'transparent',
															color: 'var(--text-main)'
														} : {
															color: 'var(--text-main)'
														}}
													>
														<span className="truncate">{child.label}</span>
													</button>
												</li>
											))}
										</ul>
									)}
								</li>
							))
						)}
				</ul>
				</nav>
			{/* Bottom section with logout and copyright */}
			<div className="mt-auto space-y-4">
				<div className="flex flex-col items-center gap-3">
					<button
						onClick={toggle}
						className="flex items-center justify-center px-6 py-2 rounded-md transition-colors duration-150 hover:opacity-90 border border-gray-600"
						style={{ backgroundColor: 'var(--card-bg)', color: 'var(--text-main)', width: '180px' }}
					>
						{theme === 'dark' ? <SunIcon className="w-5 h-5 mr-2" /> : <MoonIcon className="w-5 h-5 mr-2" />}
						<span className="font-medium">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
					</button>
					{/** Use the auth hook to logout and navigate to login */}
					<LogoutButton />
				</div>
				<div className="text-xs opacity-60 px-4 text-center" style={{ color: 'var(--text-muted)' }}>&copy; Nazamly</div>
			</div>
		</aside>
	)
}

export default Sidebar
