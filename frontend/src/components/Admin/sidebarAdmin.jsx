import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
	MoonIcon
} from '@heroicons/react/20/solid'

const defaultItems = [
	{ 
		id: 'dashboard', 
		label: 'Dashboard', 
		icon: <HomeIcon className="w-5 h-5" style={{ color: '#4F4CEE' }} />, 
		textColor: '#4F4CEE',
		children: [
			{ id: 'users', label: 'Users' },
			{ id: 'events', label: 'Events' },
			{ id: 'bazaar', label: 'Bazaars' },
			{ id: 'booths', label: 'Booths' },
			{ id: 'loyalty-partners', label: 'Loyalty Partners' }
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
	}
]

/**
 * Sidebar component (clean replacement)
 * - width: w-72
 * - centered search input in the middle area
 * - background: #0B1739
 */
const Sidebar = ({ items = defaultItems, activeId, onSelect }) => {
	const navigate = useNavigate()
	const { logout } = useAuth()
	const { theme, toggle } = useTheme()
	const [query, setQuery] = useState('')
	const [expandedItems, setExpandedItems] = useState(new Set(['dashboard', 'reports'])) // Start with dashboard and reports expanded


	const handleLogout = async () => {
		try {
			await logout()
			// Redirect to login page after successful logout
			navigate('/login')
		} catch (error) {
			console.error('Logout failed:', error)
			// Even if logout fails, redirect to login page for security
			navigate('/login')
		}
	}

	const handleChange = (e) => {
		const v = e.target.value
		setQuery(v)
		// Remove external search call - search only affects sidebar items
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
		console.log('Toggling item:', itemId) // Debug log
		setExpandedItems(prev => {
			const newSet = new Set(prev)
			if (newSet.has(itemId)) {
				newSet.delete(itemId)
			} else {
				newSet.add(itemId)
			}
			console.log('New expanded items:', Array.from(newSet)) // Debug log
			return newSet
		})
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
								placeholder="Search menu..."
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
											onSelect && onSelect(it)
										}
									}}
									className={`flex items-center w-full text-left px-3 py-2 rounded-md transition-colors duration-150 ${
										it.id === 'create' 
											? 'justify-center font-medium gap-3' 
											: it.id === activeId ? 'font-semibold' : 'hover:opacity-80'
									}`}
										style={it.id === 'create' 
											? { backgroundColor: '#4F4CEE', width: '180px', margin: '0 auto', color: '#FFFFFF' } 
											: { 
												backgroundColor: it.id === activeId ? 'var(--hover-bg)' : 'transparent',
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
														onClick={() => onSelect && onSelect(child)}
														className={`flex items-center w-full px-3 py-2 transition-colors duration-150 rounded-md ${
														it.id === 'create'
															? 'text-white hover:bg-white/10 text-left'
															: child.id === activeId 
																? 'font-semibold border-l-4 border-[#4F4CEE] text-left'
																: 'hover:opacity-80 text-left'
														}`}
														style={it.id !== 'create' ? {
															backgroundColor: child.id === activeId ? 'var(--hover-bg)' : 'transparent',
															color: 'var(--text-main)'
														} : {}}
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

					<button
						onClick={handleLogout}
						className="flex items-center justify-center px-6 py-2 text-white rounded-md transition-colors duration-150 hover:opacity-90"
						style={{ backgroundColor: '#4F4CEE', width: '180px' }}
					>
						<ArrowRightOnRectangleIcon className="w-5 h-5 mr-2" />
						<span className="font-medium">Logout</span>
					</button>
				</div>
				<div className="text-xs opacity-60 px-4 text-center" style={{ color: 'var(--text-muted)' }}>&copy; Nazamly</div>
			</div>
		</aside>
	)
}

export default Sidebar
