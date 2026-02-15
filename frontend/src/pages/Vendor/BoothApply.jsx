import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BoothGridPicker from '../../components/vendor/BoothGridPicker';
import { getPlatformBoothLayout, applyForPlatformBooth } from '../../services/vendorService';

export default function BoothApply() {
  const navigate = useNavigate();
  const [size, setSize] = React.useState('2x2');
  const [duration, setDuration] = React.useState('1 week');
  const [selected, setSelected] = React.useState(null);
  const [attendees, setAttendees] = React.useState([{ name: '', email: '', idFile: null, idFileName: '' }])
  const [loading, setLoading] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState('')
  const [success, setSuccess] = React.useState('')

  const addAttendee = () => {
    if (attendees.length >= 5) return
    setAttendees(prev => [...prev, { name: '', email: '', idFile: null, idFileName: '' }])
  }
  const updateAttendee = (i, field, value) => {
    setAttendees(prev => prev.map((a, idx) => {
      if (idx === i) {
        const updated = { ...a, [field]: value };
        // Clear any email validation errors when user starts typing
        if (field === 'email') {
          setError('');
        }
        return updated;
      }
      return a;
    }))
  }
  const removeAttendee = (i) => setAttendees(prev => prev.filter((_, idx) => idx !== i))
  
  const handleIdUpload = (i, file) => {
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        setError(`Invalid file type for attendee ${i + 1}. Please use JPG, PNG, or PDF format.`);
        return;
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        setError(`File too large for attendee ${i + 1}. Please choose a file smaller than 5MB.`);
        return;
      }
      
      // Clear any previous errors
      setError('');
      
      // Update attendee with file info
      updateAttendee(i, 'idFile', file);
      updateAttendee(i, 'idFileName', file.name);
      
      // Show temporary success message
      setSuccess(`ID document uploaded for attendee ${i + 1}: ${file.name}`);
      setTimeout(() => setSuccess(''), 3000);
    }
  }

  const handleIdRemove = (i) => {
    updateAttendee(i, 'idFile', null);
    updateAttendee(i, 'idFileName', '');
  }

  // Layout and occupancy from API
  const [layout, setLayout] = React.useState({ rows: 7, cols: 7, blocked: [] })
  const [occupancy, setOccupancy] = React.useState({})

  const loadLayout = async () => {
    setLoading(true); setError('')
    const resp = await getPlatformBoothLayout()
    if (resp.success) {
      const data = resp.data || {}
      setLayout(data.layout || { rows: 7, cols: 7, blocked: [] })
      setOccupancy(data.occupancy || {})
    } else {
      setError(resp.error || 'Failed to load platform layout')
    }
    setLoading(false)
  }

  React.useEffect(() => {
    loadLayout()
  }, [])

  // Email validation helper
  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const hasValidAttendee = React.useMemo(() => {
    return attendees.some(a => 
      (a.name && a.name.trim()) && 
      (a.email && a.email.trim() && isValidEmail(a.email.trim()))
    );
  }, [attendees]);

  const canSubmit = Boolean(selected) && hasValidAttendee && !submitting;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6" style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold font-brand text-var">Apply for Platform Booth</h1>
          <p className="muted">Pick your booth and finalize your booking.</p>
        </div>
        <Link to="/bazaars" className="text-sm muted hover:text-var underline underline-offset-4">Back to Bazaars</Link>
      </div>

      {/* Two-column layout: left details, right booking module */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left: Details + Grid (50%) */}
        <div className="space-y-4">
          {/* Picker card */}
          <div className="rounded-xl p-4 card-surface shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm muted">Select Platform Booth</span>
              <button type="button" onClick={loadLayout} disabled={loading} className="text-xs text-primary-400 hover:underline">
                {loading ? 'Refreshing…' : 'Refresh'}
              </button>
            </div>
            {error && <div className="mb-2 text-sm text-red-400">{error}</div>}
            <BoothGridPicker
              layout={layout}
              occupancy={occupancy}
              value={selected}
              onChange={setSelected}
              disabled={false}
            />
            {success && <div className="mt-2 text-sm text-green-400">{success}</div>}
          </div>
        </div>

        {/* Right: Booking sidebar */}
        <div className="lg:sticky lg:top-24">
          <div className="rounded-xl w-full max-w-full p-4 card-surface shadow-sm">
            <h2 className="text-lg font-semibold mb-3 font-brand text-var">Booking</h2>
            <div className="space-y-4">
              <label className="flex flex-col gap-2">
                <span className="text-sm muted">Booth size</span>
                <select 
                  value={size} 
                  onChange={e => setSize(e.target.value)} 
                  className="rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all" 
                  style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', border: '1px solid var(--border)' }}
                  tabIndex={0}
                >
                  <option value="2x2">2×2</option>
                  <option value="4x4">4×4</option>
                </select>
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-sm muted">Duration</span>
                <select 
                  value={duration} 
                  onChange={e => setDuration(e.target.value)} 
                  className="rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all" 
                  style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', border: '1px solid var(--border)' }}
                  tabIndex={0}
                >
                  <option>1 week</option>
                  <option>2 weeks</option>
                  <option>3 weeks</option>
                  <option>4 weeks</option>
                </select>
              </label>
              <div className="text-sm muted">
                <div><span className="opacity-80">Selected booth:</span> <span className="font-semibold text-var">{selected ?? '—'}</span></div>
              </div>
              {/* Single CTA retained at bottom; remove sidebar CTA */}
              <div className="pt-3 border-t mt-3" style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-center justify-between text-sm muted mb-2">
                  <div>Attendees (max 5)</div>
                  <button type="button" onClick={addAttendee} className="text-primary-400 text-xs hover:underline">Add attendee</button>
                </div>
                {!hasValidAttendee && (
                  <div className="text-xs text-red-400 mb-2 p-2 bg-red-900/20 border border-red-500/30 rounded">
                    ⚠️ At least one complete attendee is required (name and valid email address)
                  </div>
                )}
                <div className="space-y-3">
                  {attendees.map((a, i) => (
                    <div key={i} className="space-y-2 p-3 rounded-lg" style={{ backgroundColor: 'var(--panel-bg)', border: '1px solid var(--border)' }}>
                      <div className="flex flex-col gap-2">
                        <div className="flex gap-2">
                          <input 
                            id={`attendee-name-${i}`}
                            value={a.name} 
                            onChange={e => updateAttendee(i, 'name', e.target.value)} 
                            placeholder="Full Name" 
                            type="text"
                            tabIndex={0}
                            aria-label={`Attendee ${i + 1} Full Name`}
                            className="flex-1 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all appearance-none" 
                            style={{ 
                              backgroundColor: 'var(--input-bg)', 
                              color: 'var(--input-text)', 
                              border: '1px solid var(--border)',
                              WebkitAppearance: 'none',
                              MozAppearance: 'textfield',
                              colorScheme: 'dark'
                            }}
                          />
                        </div>
                        <div className="flex gap-2">
                          <input 
                            id={`attendee-email-${i}`}
                            value={a.email} 
                            onChange={e => updateAttendee(i, 'email', e.target.value)} 
                            placeholder="Email Address" 
                            type="email"
                            tabIndex={0}
                            aria-label={`Attendee ${i + 1} Email Address`}
                            className="flex-1 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all appearance-none" 
                            style={{ 
                              backgroundColor: 'var(--input-bg)', 
                              color: 'var(--input-text)', 
                              border: '1px solid var(--border)',
                              WebkitAppearance: 'none',
                              MozAppearance: 'textfield',
                              colorScheme: 'dark'
                            }}
                          />
                          <button 
                            type="button" 
                            onClick={() => removeAttendee(i)} 
                            tabIndex={0}
                            aria-label={`Remove attendee ${i + 1}`}
                            className="text-sm text-red-400 px-3 py-2 hover:bg-red-500/20 rounded transition-colors"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                      {/* Field validation feedback */}
                      {a.email && a.email.trim() && !isValidEmail(a.email.trim()) && (
                        <div className="text-xs text-red-400 flex items-center gap-1 mt-1">
                          ⚠️ Please enter a valid email address
                        </div>
                      )}
                      
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-2 cursor-pointer text-sm muted">
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.pdf"
                              onChange={(e) => handleIdUpload(i, e.target.files[0])}
                              className="hidden"
                              tabIndex={0}
                              aria-label={`Upload ID document for attendee ${i + 1}`}
                            />
                            <span className="px-2 py-1 bg-primary-600/20 border border-primary-500/30 rounded text-xs text-primary-300 hover:bg-primary-600/30 transition-colors font-brand focus:outline-none focus:ring-2 focus:ring-primary-500">
                              Upload ID
                            </span>
                          </label>
                          {a.idFileName && (
                            <>
                              <span className="text-xs text-green-400 flex items-center gap-1">
                                ✓ {a.idFileName}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleIdRemove(i)}
                                tabIndex={0}
                                aria-label={`Remove ID document for attendee ${i + 1}`}
                                className="px-2 py-1 bg-red-600/20 border border-red-500/30 rounded text-xs text-red-300 hover:bg-red-600/30 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
                              >
                                Remove
                              </button>
                            </>
                          )}
                        </div>
                        <div className="text-xs text-gray-400">
                          Optional: Government-issued ID (JPG, PNG, PDF • Max 5MB)
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Bottom action bar (like modal) */}
      <div className="mt-6 flex items-center justify-end gap-3">
        <button type="button" onClick={() => navigate('/bazaars')} className="px-4 py-2 rounded text-sm muted hover:text-var font-brand" style={{ backgroundColor: 'var(--input-bg)', border: '1px solid var(--border)' }}>Cancel</button>
        <button
          type="button"
          disabled={!canSubmit}
          onClick={async () => {
            setSubmitting(true); setError(''); setSuccess('')
            
            // Validate attendees before submission
            const invalidEmails = attendees
              .filter(a => a.email && a.email.trim() && !isValidEmail(a.email.trim()))
              .map((_, index) => index + 1);
            
            if (invalidEmails.length > 0) {
              setError(`Invalid email format for attendee(s): ${invalidEmails.join(', ')}`);
              setSubmitting(false);
              return;
            }

            // Prepare attendees data with ID files
            const validAttendees = attendees
              .filter(a => a.name?.trim() && a.email?.trim() && isValidEmail(a.email.trim()))
              .slice(0, 5);
            
            if (validAttendees.length === 0) {
              setError('At least one complete attendee (with name, valid email, and ID) is required');
              setSubmitting(false);
              return;
            }

            // Create FormData for file uploads
            const formData = new FormData();
            
            // Basic booth application data
            formData.append('boothSize', size);
            formData.append('setupDuration', Number(String(duration).replace(/[^0-9]/g, '')) || 1);
            formData.append('setupLocation', selected);
            formData.append('boothCode', selected);
            
            // Add attendees data as JSON string (backend expects JSON for nested objects)
            const attendeesData = validAttendees.map(attendee => ({
              name: attendee.name.trim(),
              email: attendee.email.trim()
            }));
            formData.append('attendees', JSON.stringify(attendeesData));
            
            // Add ID files (backend expects multiple files with same field name)
            validAttendees.forEach(attendee => {
              if (attendee.idFile) {
                formData.append('attendeeIds', attendee.idFile);
              }
            });
            
            console.log('Submitting form with:', {
              boothSize: size,
              setupDuration: Number(String(duration).replace(/[^0-9]/g, '')) || 1,
              setupLocation: selected,
              boothCode: selected,
              attendeesCount: validAttendees.length,
              filesCount: validAttendees.filter(a => a.idFile).length
            });

            const resp = await applyForPlatformBooth(formData);
            console.log('Application response:', resp);
            
            if (resp.success) { 
              setSuccess(resp.message || 'Application submitted successfully with ID documents!'); 
              // Give user time to see success message
              setTimeout(() => {
                navigate('/vendor/applications');
              }, 1500);
            } else { 
              setError(resp.error || 'Failed to submit application');
              console.error('Application failed:', resp);
            }
            setSubmitting(false)
          }}
          className={`px-4 py-2 rounded font-semibold font-brand border transition-all ${canSubmit ? 'bg-primary-600 hover:bg-primary-700 border-transparent text-white shadow-sm' : 'cursor-not-allowed'}`}
          style={canSubmit ? {} : { backgroundColor: 'var(--input-bg)', borderColor: 'var(--border)', color: 'var(--muted)' }}
        >
          {submitting ? 'Submitting…' : 'Select booth'}
        </button>
      </div>
    </div>
  );
}
