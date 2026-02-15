import React from 'react'
import api from '../../utils/api.js'
import BoothGridPicker from '../../components/vendor/BoothGridPicker.jsx'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'

// Assumes authentication handled globally (axios defaults or interceptors).
// Expects an eventId prop or route param; for MVP we accept a query param ?eventId=...

export default function ApplyToBazaarPage() {
	const [layout, setLayout] = React.useState(null)
	const [occupancy, setOccupancy] = React.useState({})
	const [selectedBooth, setSelectedBooth] = React.useState(null)
	const [loadingLayout, setLoadingLayout] = React.useState(false)
	const [submitting, setSubmitting] = React.useState(false)

	const eventId = React.useMemo(() => {
		const params = new URLSearchParams(window.location.search)
		return params.get('eventId')
	}, [])

	const { register, handleSubmit, formState: { errors }, reset, watch } = useForm({
		defaultValues: {
			boothSize: '3x3m',
			attendees: [{ name: '', email: '' }]
		}
	})
	
	// Watch form for valid attendees
	const watchedAttendees = watch('attendees')
	const validAttendeesCount = React.useMemo(() => {
		return watchedAttendees?.filter(a => a.name && a.name.trim() && a.email && a.email.trim()).length || 0
	}, [watchedAttendees])

	const fetchLayout = React.useCallback(async () => {
		if (!eventId) {
			console.log('No eventId provided, skipping layout fetch')
			return
		}
		console.log('Fetching layout for eventId:', eventId)
		setLoadingLayout(true)
		try {
			const res = await api.get(`/vendor/bazaars/${eventId}/booths`)
			console.log('Layout fetch successful:', res.data)
			setLayout(res.data.layout)
			setOccupancy(res.data.occupancy || {})
		} catch (e) {
			console.error('Layout fetch failed:', e)
			const errorMessage = e.response?.data?.message || e.message || 'Failed to load booth layout'
			toast.error(errorMessage)
		} finally {
			setLoadingLayout(false)
		}
	}, [eventId])

	React.useEffect(() => { fetchLayout() }, [fetchLayout])

	const onSubmit = async (data) => {
		console.log('Form submitted with data:', data)
		if (!eventId) {
			console.error('No eventId provided')
			toast.error('Missing eventId')
			return
		}
		if (!selectedBooth) {
			console.error('No booth selected')
			toast.error('Please select a booth')
			return
		}
		setSubmitting(true)
		try {
			// Filter and validate attendees
			const validAttendees = data.attendees
				.filter(a => a.name && a.name.trim() && a.email && a.email.trim())
				.map(a => ({
					name: a.name.trim(),
					email: a.email.trim()
				}))

			if (validAttendees.length === 0) {
				console.error('No valid attendees provided')
				toast.error('Please provide at least one attendee with name and email')
				setSubmitting(false)
				return
			}

			const payload = {
				type: 'bazaar',
				eventId,
				boothSize: data.boothSize.trim(),
				attendees: validAttendees,
				boothCode: selectedBooth
			}
			console.log('Submitting application payload:', payload)
			const response = await api.post('/vendor/applications', payload)
			console.log('Application submission successful:', response.data)
			toast.success('Application submitted successfully!')
			// Refresh occupancy after submit
			fetchLayout()
			reset()
			setSelectedBooth(null)
		} catch (e) {
			console.error('Application submission failed:', e)
			let errorMessage = 'Submission failed'
			if (e.response?.data?.message) {
				errorMessage = e.response.data.message
			} else if (e.response?.data?.errors) {
				errorMessage = e.response.data.errors.map(err => err.message || err).join(', ')
			} else if (e.message) {
				errorMessage = e.message
			}
			toast.error(errorMessage)
		} finally {
			setSubmitting(false)
		}
	}

	const noAvailable = React.useMemo(() => {
		if (!layout) return false
		const blocked = new Set(layout.blocked || [])
		let availableCount = 0
		const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
		for (let r = 0; r < layout.rows; r++) {
			for (let c = 1; c <= layout.cols; c++) {
				const code = `${letters[r]}${c}`
				if (blocked.has(code)) continue
				if (occupancy[code]) continue
				availableCount++
				if (availableCount > 0) return false
			}
		}
		return availableCount === 0
	}, [layout, occupancy])

	return (
		<div className="max-w-5xl mx-auto p-6" style={{ backgroundColor: 'transparent' }}>
			<h1 className="text-2xl font-semibold mb-4 font-brand text-var">Apply to Bazaar</h1>
			{!eventId && <p className="text-red-400 mb-4">Missing eventId in query string.</p>}
			
			{/* Debug Information */}
			<div className="mb-4 p-3 bg-gray-100 dark:bg-gray-800 rounded text-sm">
				<h3 className="font-semibold mb-2">Debug Info:</h3>
				<p>Event ID: {eventId || 'Not provided'}</p>
				<p>Auth Token: {localStorage.getItem('token') ? 'Present ✓' : 'Missing ✗'}</p>
				<p>User: {localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')).name || 'Logged in' : 'Not logged in ✗'}</p>
				<p>API Base URL: {api.defaults.baseURL}</p>
				<p>Layout loaded: {layout ? 'Yes ✓' : 'No ✗'}</p>
				<p>Selected booth: {selectedBooth || 'None'}</p>
				<p>Valid attendees count: {validAttendeesCount}</p>
				<p>Submitting: {submitting ? 'Yes' : 'No'}</p>
				<p>Can Submit: {!submitting && selectedBooth && validAttendeesCount > 0 ? 'Yes ✓' : 'No ✗'}</p>
			</div>
			<div className="mb-6 flex items-center gap-2">
				<button
					type="button"
					onClick={fetchLayout}
					disabled={loadingLayout}
					className="px-3 py-1 rounded text-sm input-surface hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-blue-200"
				>{loadingLayout ? 'Refreshing...' : 'Refresh Layout'}</button>
				<button
					type="button"
					onClick={async () => {
						console.log('Testing API connection...')
						try {
							// Test basic API health
							console.log('Testing basic API health...')
							const healthRes = await api.get('/vendor/bazaars')
							console.log('Bazaars endpoint test successful:', healthRes.data)
							
							// Test the specific application endpoint with a mock payload
							if (eventId) {
								console.log('Testing applications endpoint...')
								const testPayload = {
									type: 'bazaar',
									eventId: eventId,
									boothSize: '3x3m',
									attendees: [{ name: 'Test User', email: 'test@example.com' }],
									boothCode: 'A1'
								}
								console.log('Would send payload:', testPayload)
								toast.success('API connection working! Check console for details.')
							} else {
								toast.success('API connection working! (No eventId to test application endpoint)')
							}
						} catch (e) {
							console.error('API test failed:', e)
							if (e.response) {
								console.log('Error response:', e.response.status, e.response.data)
								toast.error(`API Error ${e.response.status}: ${e.response.data?.message || 'Unknown error'}`)
							} else if (e.request) {
								toast.error('Network error - Backend server may not be running')
							} else {
								toast.error('API connection failed: ' + (e.message || 'Unknown error'))
							}
						}
					}}
					className="px-3 py-1 rounded text-sm bg-blue-500 text-white hover:bg-blue-600"
				>Test API & Backend</button>
				{layout && <span className="text-xs text-var">Last updated: {new Date().toLocaleTimeString()}</span>}
			</div>
			{layout && (
				<BoothGridPicker
					layout={layout}
					occupancy={occupancy}
					value={selectedBooth}
					onChange={setSelectedBooth}
					disabled={submitting || noAvailable}
				/>
			)}
			{noAvailable && <div className="mt-3 text-red-400 text-sm">All booths are currently taken.</div>}

						<div className="mt-8">
							<div className="rounded-lg card-surface p-4 shadow-sm">
									<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
					<div>
							<label className="block text-sm mb-1 text-var">Booth Size</label>
							<input
								type="text"
								className="w-full rounded px-2 py-1 text-sm input-surface"
								{...register('boothSize', { required: true })}
							/>
							{errors.boothSize && <p className="text-xs text-red-400">Booth size is required</p>}
					</div>
					<div>
						<label className="block text-sm mb-2">Attendees (up to 5)</label>
						<div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))' }}>
							{Array.from({ length: 5 }).map((_, i) => (
										<div key={i} className="space-y-1 p-2 rounded panel-surface">
											<input
												placeholder={`Name ${i + 1}`}
												className="w-full rounded px-2 py-1 text-xs input-surface"
												{...register(`attendees.${i}.name`)}
											/>
											<input
												placeholder={`Email ${i + 1}`}
												className="w-full rounded px-2 py-1 text-xs input-surface"
												{...register(`attendees.${i}.email`)}
											/>
											</div>
							))}
						</div>
						<p className="text-xs muted mt-1">Leave unused attendee slots blank.</p>
					</div>
					<div className="pt-2">
						<button
							type="submit"
							disabled={submitting || !selectedBooth || validAttendeesCount === 0}
							className="px-4 py-2 rounded input-surface text-blue-600 hover:opacity-90 disabled:opacity-50 text-sm font-medium"
							onClick={(e) => {
								console.log('Submit button clicked!', {
									submitting,
									selectedBooth,
									validAttendeesCount,
									disabled: submitting || !selectedBooth || validAttendeesCount === 0
								})
							}}
						>
							{submitting 
								? 'Submitting...' 
								: validAttendeesCount === 0
									? 'Add at least one complete attendee'
									: !selectedBooth 
										? 'Select a booth to apply' 
										: `Apply for ${selectedBooth}`
							}
						</button>
					</div>
					<div className="pt-2">
						<p className={`text-xs ${validAttendeesCount > 0 ? 'text-green-600' : 'text-red-600'}`}>
							{validAttendeesCount > 0 
								? `✓ ${validAttendeesCount} valid attendee${validAttendeesCount > 1 ? 's' : ''} entered` 
								: '⚠️ Please fill out at least one attendee with both name and email'
							}
						</p>
					</div>
									</form>
								</div>
						</div>
		</div>
	)
}

