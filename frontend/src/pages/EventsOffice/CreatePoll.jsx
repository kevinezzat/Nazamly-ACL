import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from '../../components/EventsOffice';
import { createPoll, getPendingBoothApplications } from '../../services/pollService';

export default function CreatePoll() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [applications, setApplications] = useState([]);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    votingStartDate: '',
    votingEndDate: '',
    eventStartDate: '',
    eventEndDate: '',
    allowedRoles: ['Student'], // Default
    status: 'active',
    options: [] // Array of application IDs
  });

  useEffect(() => {
    const fetchApps = async () => {
      setLoading(true);
      const result = await getPendingBoothApplications();
      if (result.success) {
        // The API returns { applications: [...], ... } or just the array depending on implementation
        // Based on API.md it seems to return paginated result usually, but let's handle both
        const apps = result.data.applications || result.data || [];
        setApplications(apps);
      } else {
        setError('Failed to load pending applications: ' + result.error);
      }
      setLoading(false);
    };
    fetchApps();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleRoleChange = (role) => {
    setFormData(prev => {
      const roles = prev.allowedRoles.includes(role)
        ? prev.allowedRoles.filter(r => r !== role)
        : [...prev.allowedRoles, role];
      return { ...prev, allowedRoles: roles };
    });
  };

  const handleOptionToggle = (appId) => {
    setFormData(prev => {
      const options = prev.options.includes(appId)
        ? prev.options.filter(id => id !== appId)
        : [...prev.options, appId];
      return { ...prev, options };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.options.length < 2) {
      setError('Please select at least 2 vendor applications for the poll.');
      return;
    }

    setSubmitting(true);
    setError(null);

    const payload = {
      title: formData.title,
      description: formData.description,
      votingPeriod: {
        startDate: new Date(formData.votingStartDate).toISOString(),
        endDate: new Date(formData.votingEndDate).toISOString()
      },
      eventDuration: {
        startDate: new Date(formData.eventStartDate).toISOString(),
        endDate: new Date(formData.eventEndDate).toISOString()
      },
      options: formData.options,
      allowedVoters: formData.allowedRoles,
      status: formData.status
    };

    const result = await createPoll(payload);
    setSubmitting(false);

    if (result.success) {
      navigate('/eventsoffice/polls');
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-screen flex transition-colors duration-300" style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-main)' }}>
      <Sidebar activeId="create-poll" />
      
      <div className="flex-1 p-8 overflow-y-auto h-screen">
        <h1 className="text-3xl font-bold mb-8">Create New Poll</h1>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
          {/* Basic Info */}
          <div className="p-6 rounded-lg shadow-sm" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)' }}>
            <h2 className="text-xl font-semibold mb-4">Poll Details</h2>
            
            <div className="grid grid-cols-1 gap-6">
              <div>
                <label className="block text-sm font-medium mb-2">Title *</label>
                <input
                  type="text"
                  name="title"
                  required
                  value={formData.title}
                  onChange={handleChange}
                  className="w-full p-2 rounded border bg-transparent"
                  style={{ borderColor: 'var(--border-color)' }}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  name="description"
                  rows="3"
                  value={formData.description}
                  onChange={handleChange}
                  className="w-full p-2 rounded border bg-transparent"
                  style={{ borderColor: 'var(--border-color)' }}
                />
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="p-6 rounded-lg shadow-sm" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)' }}>
            <h2 className="text-xl font-semibold mb-4">Dates</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium mb-2">Voting Start Date *</label>
                <input
                  type="datetime-local"
                  name="votingStartDate"
                  required
                  value={formData.votingStartDate}
                  onChange={handleChange}
                  className="w-full p-2 rounded border bg-transparent"
                  style={{ borderColor: 'var(--border-color)' }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Voting End Date *</label>
                <input
                  type="datetime-local"
                  name="votingEndDate"
                  required
                  value={formData.votingEndDate}
                  onChange={handleChange}
                  className="w-full p-2 rounded border bg-transparent"
                  style={{ borderColor: 'var(--border-color)' }}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Event Start Date *</label>
                <input
                  type="datetime-local"
                  name="eventStartDate"
                  required
                  value={formData.eventStartDate}
                  onChange={handleChange}
                  className="w-full p-2 rounded border bg-transparent"
                  style={{ borderColor: 'var(--border-color)' }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Event End Date *</label>
                <input
                  type="datetime-local"
                  name="eventEndDate"
                  required
                  value={formData.eventEndDate}
                  onChange={handleChange}
                  className="w-full p-2 rounded border bg-transparent"
                  style={{ borderColor: 'var(--border-color)' }}
                />
              </div>
            </div>
          </div>

          {/* Roles */}
          <div className="p-6 rounded-lg shadow-sm" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)' }}>
            <h2 className="text-xl font-semibold mb-4">Allowed Voters</h2>
            <div className="flex gap-4 flex-wrap">
              {['Student', 'Staff', 'TA', 'Professor'].map(role => (
                <label key={role} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.allowedRoles.includes(role)}
                    onChange={() => handleRoleChange(role)}
                    className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{role}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Vendor Selection */}
          <div className="p-6 rounded-lg shadow-sm" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)' }}>
            <h2 className="text-xl font-semibold mb-4">Select Vendors (Platform Booths)</h2>
            <p className="text-sm mb-4 opacity-70">Select at least 2 vendors from platform booths who have applied during the same durations.</p>
            
            {loading ? (
              <p>Loading applications...</p>
            ) : applications.length === 0 ? (
              <p className="text-amber-600 dark:text-amber-400">No pending platform booth applications found. Vendors need to apply for platform booths first before they can be added to a poll.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {applications.map(app => (
                  <div 
                    key={app._id}
                    onClick={() => handleOptionToggle(app._id)}
                    className={`p-4 rounded border cursor-pointer transition-all ${
                      formData.options.includes(app._id) 
                        ? 'border-indigo-500 ring-1 ring-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' 
                        : 'border-gray-200 dark:border-gray-700 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium">{app.vendor?.CompanyName || app.vendor?.companyName || 'Unknown Vendor'}</h3>
                        <p className="text-sm opacity-70">
                          Platform Booth
                          {app.boothCode && <span className="ml-2 px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 rounded text-xs font-medium">📍 {app.boothCode}</span>}
                        </p>
                        <p className="text-sm opacity-70 mt-1">
                          {app.boothSize && <span>Size: {app.boothSize}</span>}
                          {app.setupDuration && <span className="ml-2">• Duration: {app.setupDuration} weeks</span>}
                        </p>
                        <p className="text-xs mt-1 opacity-50">Applied: {new Date(app.submittedAt).toLocaleDateString()}</p>
                      </div>
                      {formData.options.includes(app._id) && (
                        <span className="text-indigo-600 font-bold">✓</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-4">
            <button
              type="button"
              onClick={() => navigate('/eventsoffice/polls')}
              className="px-6 py-2 rounded border border-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || formData.options.length < 2}
              className="px-6 py-2 rounded bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Creating...' : 'Create Poll'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
