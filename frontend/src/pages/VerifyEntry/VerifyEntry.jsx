import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';

const VerifyEntry = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [verificationResult, setVerificationResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const verifyToken = async () => {
      const token = searchParams.get('token');

      if (!token) {
        setError('No verification token provided');
        setLoading(false);
        return;
      }

      try {
        const response = await api.get('/vendor/verify-entry', {
          params: { token }
        });

        setVerificationResult(response.data);
      } catch (err) {
        const errorData = err.response?.data;
        if (errorData?.allowed !== undefined) {
          setVerificationResult(errorData);
        } else {
          setError(errorData?.message || err.message || 'Failed to verify entry');
        }
      } finally {
        setLoading(false);
      }
    };

    verifyToken();
  }, [searchParams]);

  // Format date helper
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Get event type badge color
  const getEventTypeBadge = (type) => {
    const types = {
      'Bazaar': { bg: 'bg-orange-100', text: 'text-orange-800', icon: '🛍️' },
      'Conference': { bg: 'bg-blue-100', text: 'text-blue-800', icon: '🎤' },
      'Workshop': { bg: 'bg-purple-100', text: 'text-purple-800', icon: '🔧' },
      'Trip': { bg: 'bg-green-100', text: 'text-green-800', icon: '🚌' }
    };
    return types[type] || { bg: 'bg-gray-100', text: 'text-gray-800', icon: '📅' };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Verifying access...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
          <div className="text-center mb-6">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-5xl">❌</span>
            </div>
            <h1 className="text-3xl font-bold text-red-600 mb-2">Error</h1>
            <p className="text-gray-600">{error}</p>
          </div>
          <button
            onClick={() => navigate('/')}
            className="w-full bg-gray-600 text-white py-3 rounded-lg font-semibold hover:bg-gray-700 transition"
          >
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  const { allowed, message, type, attendee, vendor, event, booth } = verificationResult || {};

  // ========== EXTERNAL VISITOR VIEW ==========
  if (allowed && type === 'external-visitor') {
    const typeBadge = getEventTypeBadge(event?.type);
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-lg w-full overflow-hidden relative">
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-200 to-purple-200 rounded-bl-full opacity-50"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-pink-200 to-purple-200 rounded-tr-full opacity-50"></div>
          
          {/* Header */}
          <div className="text-center mb-8 relative z-10">
            <div className="w-24 h-24 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
              <span className="text-5xl">🎟️</span>
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-2">
              External Visitor Pass
            </h1>
            <p className="text-gray-500">Welcome to GUC Events</p>
          </div>

          {/* Event Type Badge */}
          <div className="flex justify-center mb-6">
            <span className={`${typeBadge.bg} ${typeBadge.text} px-6 py-2 rounded-full text-lg font-semibold inline-flex items-center gap-2 shadow-sm`}>
              <span>{typeBadge.icon}</span>
              {event?.type || 'Event'}
            </span>
          </div>

          {/* Event Details Card */}
          <div className="bg-gradient-to-br from-gray-50 to-indigo-50 rounded-2xl p-6 mb-6 border border-indigo-100">
            <h2 className="text-2xl font-bold text-gray-800 mb-4 text-center">
              {event?.name}
            </h2>
            
            <div className="space-y-4">
              {/* Date & Time */}
              <div className="flex items-start gap-4 p-3 bg-white rounded-xl shadow-sm">
                <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <span className="text-2xl">📅</span>
                </div>
                <div>
                  <p className="text-sm text-gray-500 font-medium">Date & Time</p>
                  <p className="text-gray-800 font-semibold">{formatDate(event?.startDate)}</p>
                  <p className="text-indigo-600 text-sm">
                    {formatTime(event?.startDate)} - {formatTime(event?.endDate)}
                  </p>
                </div>
              </div>

              {/* Location */}
              <div className="flex items-start gap-4 p-3 bg-white rounded-xl shadow-sm">
                <div className="w-12 h-12 bg-pink-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <span className="text-2xl">📍</span>
                </div>
                <div>
                  <p className="text-sm text-gray-500 font-medium">Location</p>
                  <p className="text-gray-800 font-semibold">{event?.location || 'TBA'}</p>
                </div>
              </div>

              {/* Event Description */}
              {event?.description && (
                <div className="flex items-start gap-4 p-3 bg-white rounded-xl shadow-sm">
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <span className="text-2xl">📝</span>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">About</p>
                    <p className="text-gray-700 text-sm line-clamp-3">{event?.description}</p>
                  </div>
                </div>
              )}

              {/* Capacity */}
              {event?.capacity && (
                <div className="p-3 bg-white rounded-xl shadow-sm text-center">
                  <p className="text-sm text-gray-500">Capacity</p>
                  <p className="text-xl font-bold text-indigo-600">{event.capacity}</p>
                </div>
              )}
            </div>
          </div>

          {/* Access Status */}
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4 mb-6">
            <div className="flex items-center gap-3">
              <span className="text-3xl">✅</span>
              <div>
                <p className="font-semibold text-green-800">Access Granted</p>
                <p className="text-green-600 text-sm">You may enter the event venue</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center">
            <p className="text-gray-400 text-xs mb-4">
              This is a digital visitor pass for external guests
            </p>
            <button
              onClick={() => navigate('/')}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-3 rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 transition shadow-lg"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ========== BOOTH ATTENDEE VIEW (Existing) ==========
  if (allowed) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-2xl w-full">
          {/* Success Header */}
          <div className="text-center mb-8">
            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
              <span className="text-6xl">✅</span>
            </div>
            <h1 className="text-4xl font-bold text-green-600 mb-2">Entry Authorized</h1>
            <p className="text-gray-600 text-lg">{message}</p>
          </div>

          {/* Attendee Information */}
          <div className="space-y-4">
            <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Attendee Information</h2>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Name:</span>
                  <span className="text-gray-900 font-semibold">{attendee?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Email:</span>
                  <span className="text-gray-900">{attendee?.email}</span>
                </div>
              </div>
            </div>

            {/* Vendor Information */}
            <div className="bg-purple-50 border-l-4 border-purple-500 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Vendor Information</h2>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Company:</span>
                  <span className="text-gray-900 font-semibold">{vendor?.company}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Vendor:</span>
                  <span className="text-gray-900">{vendor?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Booth Code:</span>
                  <span className="text-gray-900 font-mono bg-purple-100 px-2 py-1 rounded">{booth?.code}</span>
                </div>
              </div>
            </div>

            {/* Event Information */}
            <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Event Information</h2>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Event:</span>
                  <span className="text-gray-900">{event?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Date:</span>
                  <span className="text-gray-900">{formatDate(event?.date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Location:</span>
                  <span className="text-gray-900">{event?.location}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="mt-8 text-center">
            <p className="text-green-700 font-semibold text-lg mb-4">
              🎫 This attendee is authorized to enter the university
            </p>
            <button
              onClick={() => navigate('/')}
              className="bg-green-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-green-700 transition shadow-lg"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Entry Denied
  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-2xl w-full">
        {/* Denied Header */}
        <div className="text-center mb-8">
          <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-6xl">🚫</span>
          </div>
          <h1 className="text-4xl font-bold text-red-600 mb-2">Entry Denied</h1>
          <p className="text-gray-600 text-lg">{message}</p>
        </div>

        {/* Details if available */}
        {verificationResult?.details && (
          <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Details</h2>
            <pre className="text-sm text-gray-700 whitespace-pre-wrap">
              {JSON.stringify(verificationResult.details, null, 2)}
            </pre>
          </div>
        )}

        {/* Warning Message */}
        <div className="bg-yellow-50 border-l-4 border-yellow-500 rounded-lg p-6 mb-6">
          <p className="text-yellow-800">
            ⚠️ This attendee is <strong>NOT authorized</strong> to enter the university.
            Please contact the Events Office for assistance.
          </p>
        </div>

        {/* Action Button */}
        <button
          onClick={() => navigate('/')}
          className="w-full bg-gray-600 text-white py-3 rounded-lg font-semibold hover:bg-gray-700 transition"
        >
          Go to Home
        </button>
      </div>
    </div>
  );
};

export default VerifyEntry;
