import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchCourts } from '../../services/courtsService';
import { fetchMatchRequests, createMatchRequest, getMyMatchRequests, deleteMatchRequest, joinMatchRequest } from '../../services/matchService';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import { Calendar } from 'lucide-react';

export default function MatchMaking() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('find'); // 'find', 'request', or 'mine'
  const [courts, setCourts] = useState([]);
  const [requests, setRequests] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [formData, setFormData] = useState({
    courtId: '',
    date: '',
    time: '',
    level: 'Intermediate',
    sport: '',
    contact: '',
    capacity: 2
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [courtsRes, requestsRes, myRequestsRes] = await Promise.all([
          fetchCourts(),
          fetchMatchRequests(),
          getMyMatchRequests()
        ]);
        
        if (courtsRes.success) setCourts(courtsRes.data || []);
        if (requestsRes.success) setRequests(requestsRes.data || []);
        if (myRequestsRes.success) setMyRequests(myRequestsRes.data || []);
      } catch (error) {
        console.error("Failed to load data", error);
        toast.error("Failed to load data");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleDelete = async (requestId) => {
    if (!window.confirm("Are you sure you want to delete this request?")) return;
    
    try {
      const response = await deleteMatchRequest(requestId);
      if (response.success) {
        toast.success("Request deleted successfully");
        setMyRequests(prev => prev.filter(req => req.id !== requestId));
        setRequests(prev => prev.filter(req => req.id !== requestId));
      } else {
        toast.error("Failed to delete request");
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete request");
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.courtId || !formData.date || !formData.time || !formData.contact) {
      toast.error("Please fill in all required fields");
      return;
    }

    const selectedCourt = courts.find(c => c.id === formData.courtId || c._id === formData.courtId);
    // We don't need to manually construct the full payload with mock user data anymore
    // The service will handle mapping formData to the backend expected format
    
    try {
      const response = await createMatchRequest(formData);
      if (response.success) {
        toast.success("Match request posted successfully!");
        // Add the returned real data to local list
        setRequests(prev => [...prev, response.data]);
        setMyRequests(prev => [...prev, response.data]);
        setActiveTab('find'); // Switch to list view
        // Reset form
        setFormData({
          courtId: '',
          date: '',
          time: '',
          level: 'Intermediate',
          sport: '',
          contact: '',
          capacity: 2
        });
      } else {
        toast.error("Failed to post request");
      }
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || "Failed to post request");
    }
  };

  return (
    <div className="min-h-screen bg-theme-bg text-theme-text pb-12 transition-colors duration-300">
      {/* Header */}
      <div className="navVarBg backdrop-blur-lg shadow-sm border-b border-white/10 transition-colors duration-300">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-4 mb-4">
            <button 
              onClick={() => navigate('/courts')}
              className="text-theme-muted hover:text-indigo-500 transition-colors"
            >
              ← Back to Courts
            </button>
          </div>
          <h1 className="text-3xl font-bold text-var font-brand">
            Find a Match Partner
          </h1>
          <p className="text-theme-muted mt-2">
            Looking for someone to play with? Find open requests or post your own.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b border-theme-border">
          <button
            onClick={() => setActiveTab('find')}
            className={`pb-4 px-4 font-medium transition-colors relative ${
              activeTab === 'find' 
                ? 'text-indigo-500' 
                : 'text-theme-muted hover:text-theme-text'
            }`}
          >
            Find a Partner
            {activeTab === 'find' && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-500 rounded-t-full" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('mine')}
            className={`pb-4 px-4 font-medium transition-colors relative ${
              activeTab === 'mine' 
                ? 'text-indigo-500' 
                : 'text-theme-muted hover:text-theme-text'
            }`}
          >
            My Requests
            {activeTab === 'mine' && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-500 rounded-t-full" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('request')}
            className={`ml-auto pb-4 px-4 font-medium transition-colors relative ${
              activeTab === 'request' 
                ? 'text-indigo-500' 
                : 'text-theme-muted hover:text-theme-text'
            }`}
          >
            Post a Request
            {activeTab === 'request' && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-500 rounded-t-full" />
            )}
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-theme-muted">Loading...</div>
        ) : (
          <>
            {/* Find Partner Tab */}
            {activeTab === 'find' && (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {requests.length === 0 ? (
                  <div className="col-span-full text-center py-12 bg-theme-card rounded-xl border border-dashed border-theme-border">
                    <p className="text-theme-muted">No active match requests found.</p>
                    <button 
                      onClick={() => setActiveTab('request')}
                      className="mt-4 text-indigo-500 font-medium hover:underline"
                    >
                      Be the first to post one!
                    </button>
                  </div>
                ) : (
                  requests.map((req) => (
                    <div key={req.id} className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition-all duration-300">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <span className="inline-block px-2 py-1 text-xs font-semibold bg-indigo-50 text-indigo-700 rounded-full mb-2">
                            {req.sport}
                          </span>
                          <h3 className="font-bold text-lg text-slate-900">{req.courtName}</h3>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-slate-900">{req.date}</div>
                          <div className="text-sm text-slate-500">{req.time}</div>
                        </div>
                      </div>
                      
                      <div className="space-y-2 mb-6">
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <span className="font-medium text-slate-900">Player:</span> {req.requesterName} ({req.requesterRole})
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <span className="font-medium text-slate-900">Level:</span> {req.level}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <span className="font-medium text-slate-900">Players:</span> {req.currentPlayers} / {req.capacity}
                        </div>
                      </div>

                      {(() => {
                        const isJoined = user && (req.joinedPlayers.includes(user._id) || req.joinedPlayers.includes(user.id));
                        
                        return (
                          <button 
                            disabled={isJoined}
                            onClick={async () => {
                              if (isJoined) return;
                              
                              // 1. Attempt to join the match
                              const joinRes = await joinMatchRequest(req.id);
                              
                              if (!joinRes.success) {
                                // If already joined or owner, just show error (or maybe allow contact anyway?)
                                // For now, show error as per requirement to handle capacity
                                toast.error(joinRes.error || "Failed to join match");
                                return;
                              }

                              // Update local state
                              if (joinRes.data.currentPlayers >= joinRes.data.capacity) {
                                setRequests(prev => prev.filter(r => r.id !== req.id));
                                toast.success("You joined! The match is now full.");
                              } else {
                                setRequests(prev => prev.map(r => r.id === req.id ? joinRes.data : r));
                                toast.success("You joined the match!");
                              }

                              // 2. Open contact info
                              const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(req.contact);
                              let href;

                              if (isEmail) {
                                const subject = encodeURIComponent(`Match Request: ${req.sport} at ${req.courtName}`);
                                const body = encodeURIComponent(`Hi ${req.requesterName},\n\nI saw your request for ${req.sport} at ${req.courtName} on ${req.date} at ${req.time}.\n\nI've joined your match request!`);
                                href = `https://mail.google.com/mail/?view=cm&fs=1&to=${req.contact}&su=${subject}&body=${body}`;
                              } else {
                                const message = `Hi ${req.requesterName}, I saw your request for ${req.sport} at ${req.courtName} on ${req.date} at ${req.time}. I've joined your match request!`;
                                href = `https://wa.me/${req.contact.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
                              }

                              // Try to open automatically
                              window.open(href, '_blank');

                              toast((t) => (
                                <span>
                                  Contact <b>{req.requesterName}</b> via {isEmail ? 'Email' : 'WhatsApp'}:<br/>
                                  <a 
                                    href={href} 
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-indigo-500 underline font-bold"
                                  >
                                    {req.contact}
                                  </a>
                                </span>
                              ), { duration: 5000 });
                            }}
                            className={`w-full py-2 px-4 rounded-lg font-medium transition-colors shadow-sm ${
                              isJoined 
                                ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                                : 'bg-indigo-600 text-white hover:bg-indigo-700'
                            }`}
                          >
                            {isJoined ? 'Joined Already' : 'Join & Contact'}
                          </button>
                        );
                      })()}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Request Partner Tab */}
            {activeTab === 'request' && (
              <div className="max-w-2xl mx-auto bg-theme-card rounded-xl p-8 shadow-sm border border-theme-border transition-colors duration-300">
                <h2 className="text-xl font-bold mb-6 text-theme-text">Post a Match Request</h2>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-theme-text mb-2">
                        Select Court
                      </label>
                      <select
                        name="courtId"
                        value={formData.courtId}
                        onChange={handleInputChange}
                        className="w-full rounded-lg border-theme-border bg-theme-input text-theme-text focus:ring-indigo-500 focus:border-indigo-500"
                        required
                      >
                        <option value="">-- Select a Court --</option>
                        {courts.map(court => (
                          <option key={court.id || court._id} value={court.id || court._id}>
                            {court.name} ({court.type})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-theme-text mb-2">
                        Sport
                      </label>
                      <input
                        type="text"
                        name="sport"
                        value={formData.sport}
                        onChange={handleInputChange}
                        placeholder="e.g. Tennis, Basketball"
                        className="w-full rounded-lg border-theme-border bg-theme-input text-theme-text focus:ring-indigo-500 focus:border-indigo-500"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-theme-text mb-2">
                        Date
                      </label>
                      <div className="relative">
                        <input
                          type="date"
                          name="date"
                          value={formData.date}
                          min={new Date().toISOString().split('T')[0]}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border-theme-border bg-theme-input text-theme-text focus:ring-indigo-500 focus:border-indigo-500 pl-10 [color-scheme:dark]"
                          required
                        />
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-theme-muted pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-theme-text mb-2">
                        Time Slot
                      </label>
                      <select
                        name="time"
                        value={formData.time}
                        onChange={handleInputChange}
                        className="w-full rounded-lg border-theme-border bg-theme-input text-theme-text focus:ring-indigo-500 focus:border-indigo-500"
                        required
                      >
                        <option value="">-- Select Time --</option>
                        <option value="08:15 - 09:45">08:15 - 09:45</option>
                        <option value="10:00 - 11:30">10:00 - 11:30</option>
                        <option value="11:45 - 13:15">11:45 - 13:15</option>
                        <option value="13:45 - 15:15">13:45 - 15:15</option>
                        <option value="15:45 - 17:15">15:45 - 17:15</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-theme-text mb-2">
                        Skill Level
                      </label>
                      <select
                        name="level"
                        value={formData.level}
                        onChange={handleInputChange}
                        className="w-full rounded-lg border-theme-border bg-theme-input text-theme-text focus:ring-indigo-500 focus:border-indigo-500"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                        <option value="Pro">Pro</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-theme-text mb-2">
                        Players Needed (Capacity)
                      </label>
                      <input
                        type="number"
                        name="capacity"
                        value={formData.capacity}
                        min="2"
                        max="20"
                        onChange={handleInputChange}
                        className="w-full rounded-lg border-theme-border bg-theme-input text-theme-text focus:ring-indigo-500 focus:border-indigo-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-theme-text mb-2">
                        Contact Info (Email/Phone)
                      </label>
                      <input
                        type="text"
                        name="contact"
                        value={formData.contact}
                        onChange={handleInputChange}
                        placeholder="How can they reach you?"
                        className="w-full rounded-lg border-theme-border bg-theme-input text-theme-text focus:ring-indigo-500 focus:border-indigo-500"
                        required
                      />
                    </div>
                  </div>

                  <div className="pt-4">
                    <button
                      type="submit"
                      className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-colors shadow-md"
                    >
                      Post Request
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* My Requests Tab */}
            {activeTab === 'mine' && (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {myRequests.length === 0 ? (
                  <div className="col-span-full text-center py-12 bg-theme-card rounded-xl border border-dashed border-theme-border">
                    <p className="text-theme-muted">You haven't posted any match requests yet.</p>
                    <button 
                      onClick={() => setActiveTab('request')}
                      className="mt-4 text-indigo-500 font-medium hover:underline"
                    >
                      Post one now!
                    </button>
                  </div>
                ) : (
                  myRequests.map((req) => (
                    <div key={req.id} className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition-all duration-300 relative">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <span className="inline-block px-2 py-1 text-xs font-semibold bg-indigo-50 text-indigo-700 rounded-full mb-2">
                            {req.sport}
                          </span>
                          <h3 className="font-bold text-lg text-slate-900">{req.courtName}</h3>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-slate-900">{req.date}</div>
                          <div className="text-sm text-slate-500">{req.time}</div>
                        </div>
                      </div>
                      
                      <div className="space-y-2 mb-6">
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <span className="font-medium text-slate-900">Level:</span> {req.level}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <span className="font-medium text-slate-900">Contact:</span> {req.contact}
                        </div>
                      </div>

                      <button 
                        onClick={() => handleDelete(req.id)}
                        className="w-full py-2 px-4 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        Delete Request
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
