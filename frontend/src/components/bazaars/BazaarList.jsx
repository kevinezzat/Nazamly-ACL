import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import useEvents from '../../hooks/useEvents';
import EventCard from '../landing/EventCard';
import VendorEventCard from '../vendor/VendorEventCard';
import useAuth from '../../hooks/useAuth';
import { getVendorApplications } from '../../services/vendorService';

const PAGE_SIZE = 8;

export default function BazaarList({ params, query = '', date = '' }) {
  const { user } = useAuth();
  const [page, setPage] = useState(1);

  // Reset page when filters change
  React.useEffect(() => {
    setPage(1);
  }, [query, date]);

  const fetchParams = useMemo(() => {
    const p = { ...params, page, limit: PAGE_SIZE };
    
    // Handle search query
    if (query) {
      p.search = query;
    }

    // Handle date filter
    if (date) {
      const d = new Date(date);
      if (!isNaN(d.getTime())) {
        const startOfDay = new Date(d);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(d);
        endOfDay.setHours(23, 59, 59, 999);
        p.startDateFrom = startOfDay.toISOString();
        p.startDateTo = endOfDay.toISOString();
      }
    }
    
    return p;
  }, [params, page, query, date]);

  const { events = [], loading, error, meta } = useEvents(fetchParams);

  const [appliedIds, setAppliedIds] = useState(() => new Set());
  const [showIdUpload, setShowIdUpload] = useState(null); // Track which event's ID upload is shown
  const [attendeeData, setAttendeeData] = useState({
    name: '',
    email: '',
    idFile: null,
    idFileName: ''
  });
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Load vendor applications and build a set of event IDs already applied to (pending/approved)
  React.useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (user?.role !== 'Vendor') return;
      try {
        const res = await getVendorApplications({ page: 1, limit: 100 });
        if (!mounted || !res?.success) return;
        const list = res.data || [];
        const set = new Set();
        for (const app of list) {
          const status = (app.status || '').toLowerCase();
          // consider already applied if pending or approved
          if (status === 'rejected') continue;
          // Extract event id from various API shapes
          let eid = null;
          if (typeof app.eventId === 'string') eid = app.eventId;
          if (!eid && app.eventId && typeof app.eventId === 'object') eid = app.eventId._id || app.eventId.id;
          if (!eid && app.event && typeof app.event === 'object') eid = app.event._id || app.event.id;
          if (eid) set.add(String(eid));
        }
        if (mounted) setAppliedIds(set);
      } catch {
        // ignore errors; default is no applied IDs
      }
    };
    load();
    return () => { mounted = false; };
  }, [user]);

  // Server-side pagination: events are already filtered and paginated
  const totalPages = meta?.pages || meta?.totalPages || 1;
  const pageItems = events;

  // ID Upload handlers
  const handleIdUpload = (file) => {
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        setUploadError('ID file must be JPG, PNG, or PDF format');
        return;
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        setUploadError('ID file must be smaller than 5MB');
        return;
      }
      setAttendeeData(prev => ({
        ...prev,
        idFile: file,
        idFileName: file.name
      }));
      setUploadError(''); // Clear any previous errors
    }
  };

  const handleIdRemove = () => {
    setAttendeeData(prev => ({
      ...prev,
      idFile: null,
      idFileName: ''
    }));
  };

  const handleAttendeeSubmit = async (_eventId) => {
    if (!attendeeData.name.trim() || !attendeeData.email.trim() || !attendeeData.idFile) {
      setUploadError('Please fill all fields and upload your ID');
      return;
    }

    setSubmitting(true);
    setUploadError('');
    setUploadSuccess('');

    try {
      // Simulate API call for attendee registration
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Here you would make the actual API call to register the attendee
      // const formData = new FormData();
      // formData.append('eventId', eventId);
      // formData.append('name', attendeeData.name.trim());
      // formData.append('email', attendeeData.email.trim());
      // formData.append('idFile', attendeeData.idFile);
      // const response = await registerForBazaar(formData);
      
      setUploadSuccess('Successfully registered for the bazaar!');
      setShowIdUpload(null);
      setAttendeeData({ name: '', email: '', idFile: null, idFileName: '' });
    } catch {
      setUploadError('Failed to register. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const openIdUpload = (eventId) => {
    setShowIdUpload(eventId);
    setUploadError('');
    setUploadSuccess('');
  };

  const closeIdUpload = () => {
    setShowIdUpload(null);
    setAttendeeData({ name: '', email: '', idFile: null, idFileName: '' });
    setUploadError('');
    setUploadSuccess('');
  };

  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold font-brand text-text-var">Upcoming Bazaars</h2>
        </div>

        {error && <div className="text-error-text text-sm mb-4">{error}</div>}
        {loading ? (
          <div className="text-text-var">Loading bazaars...</div>
        ) : pageItems.length === 0 ? (
          <div className="text-muted">No bazaars found.</div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {pageItems.map((event, idx) => (
                <motion.div
                  key={event._id || event.id || idx}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: (idx % PAGE_SIZE) * 0.05 }}
                >
                  <div className="relative group" style={{ width: 285 }}>
                    {/* Rely on VendorEventCard's own overlay (Details + Apply) to avoid click conflicts */}
                    {user?.role === 'Vendor' ? (
                      <VendorEventCard
                        event={event}
                        hasApplied={appliedIds.has(String(event._id || event.id || event.eventId))}
                        onApplied={(id) => {
                          setAppliedIds(prev => {
                            const next = new Set(prev);
                            next.add(String(id || event._id || event.id || event.eventId));
                            return next;
                          });
                        }}
                      />
                    ) : (
                      <div className="relative">
                        <EventCard event={event} />
                        {/* Add ID Upload button for individual attendees */}
                        {user && ['Student', 'Staff', 'TA', 'Professor'].includes(user.role) && (
                          <div className="absolute bottom-2 right-2">
                            <button
                              onClick={() => openIdUpload(event._id || event.id)}
                              className="px-3 py-1 bg-primary-600/90 hover:bg-primary-500 text-white text-xs rounded-md transition-colors backdrop-blur-sm"
                            >
                              Register & Upload ID
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-center gap-3 mt-8">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 rounded bg-button-surface hover:bg-button-surface-dark disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Prev
              </button>
              <span className="text-sm text-muted">Page {page} of {totalPages}</span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1 rounded bg-button-surface hover:bg-button-surface-dark disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </>
        )}
      </div>

      {/* ID Upload Modal */}
      {showIdUpload && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 rounded-xl border border-white/10 p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Register for Bazaar</h3>
              <button 
                onClick={closeIdUpload}
                className="text-gray-400 hover:text-white text-xl"
              >
                ×
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-300 mb-2">Full Name</label>
                <input
                  type="text"
                  value={attendeeData.name}
                  onChange={(e) => setAttendeeData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full bg-slate-800/60 border border-white/10 rounded px-3 py-2 text-white"
                  placeholder="Enter your full name"
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-300 mb-2">Email Address</label>
                <input
                  type="email"
                  value={attendeeData.email}
                  onChange={(e) => setAttendeeData(prev => ({ ...prev, email: e.target.value }))}
                  className="w-full bg-slate-800/60 border border-white/10 rounded px-3 py-2 text-white"
                  placeholder="Enter your email address"
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-300 mb-2">Government ID</label>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={(e) => handleIdUpload(e.target.files[0])}
                        className="hidden"
                      />
                      <span className="px-3 py-2 bg-primary-600/20 border border-primary-500/30 rounded text-sm text-primary-300 hover:bg-primary-600/30 transition-colors">
                        {attendeeData.idFileName ? 'Change ID' : 'Upload ID'}
                      </span>
                    </label>
                    {attendeeData.idFileName && (
                      <>
                        <span className="text-sm text-green-400 flex items-center gap-1">
                          ✓ {attendeeData.idFileName}
                        </span>
                        <button
                          type="button"
                          onClick={handleIdRemove}
                          className="px-2 py-1 bg-red-600/20 border border-red-500/30 rounded text-xs text-red-300 hover:bg-red-600/30 transition-colors"
                        >
                          Remove
                        </button>
                      </>
                    )}
                  </div>
                  <div className="text-xs text-gray-400">
                    Required: Government-issued ID (JPG, PNG, PDF • Max 5MB)
                  </div>
                </div>
              </div>
              
              {uploadError && (
                <div className="text-sm text-red-400 bg-red-900/20 border border-red-500/30 rounded p-2">
                  {uploadError}
                </div>
              )}
              
              {uploadSuccess && (
                <div className="text-sm text-green-400 bg-green-900/20 border border-green-500/30 rounded p-2">
                  {uploadSuccess}
                </div>
              )}
              
              <div className="flex gap-3 pt-2">
                <button
                  onClick={closeIdUpload}
                  className="flex-1 px-4 py-2 bg-slate-800/60 border border-white/10 text-gray-300 rounded hover:bg-slate-700/60 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleAttendeeSubmit(showIdUpload)}
                  disabled={!attendeeData.name.trim() || !attendeeData.email.trim() || !attendeeData.idFile || submitting}
                  className={`flex-1 px-4 py-2 rounded font-semibold transition-colors ${
                    attendeeData.name.trim() && attendeeData.email.trim() && attendeeData.idFile && !submitting
                      ? 'bg-primary-600 hover:bg-primary-500 text-white'
                      : 'bg-slate-700/60 border-white/10 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {submitting ? 'Registering...' : 'Register'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
