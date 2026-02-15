import React, { useState, useEffect } from 'react';
import { Calendar, CheckCircle, XCircle, Settings, User, Wallet, Award } from 'lucide-react';
import { toast } from 'react-toastify';
import useAuth from '../hooks/useAuth';
import ConnectCalendarButton from '../components/common/ConnectCalendarButton';
import Button from '../components/ui/Button';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/**
 * ProfilePage Component
 * User profile and settings page with Google Calendar integration
 */
const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  // Handle successful calendar connection callback
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const calendarStatus = urlParams.get('calendar');

    if (calendarStatus === 'success') {
      // Fetch fresh user data from backend to get updated googleCalendarConnected status
      const refreshUserData = async () => {
        try {
          const response = await axios.get(
            `${API_URL}/users/me`,
            { withCredentials: true }
          );
          
          if (response.data.success && response.data.user) {
            // Update user context with fresh data from backend
            const freshUser = response.data.user;
            console.log('🔄 Fetched fresh user data from backend');
            console.log('googleCalendarConnected:', freshUser.googleCalendarConnected);
            
            updateUser(freshUser);
            toast.success('✅ Calendar successfully connected!');
          }
        } catch (error) {
          console.error('Error fetching updated user data:', error);
          toast.success('✅ Calendar successfully connected!');
          // Still show success even if refresh fails - the connection worked
        }
      };
      
      refreshUserData();
      // Clear query param
      window.history.replaceState({}, '', window.location.pathname);
    } else if (calendarStatus === 'error') {
      const errorMessage = urlParams.get('message') || 'Failed to connect calendar';
      toast.error(`❌ Calendar connection failed: ${errorMessage}`);
      // Clear query param
      window.history.replaceState({}, '', window.location.pathname);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDisconnect = async () => {
    try {
      setIsDisconnecting(true);
      const response = await axios.post(
        `${API_URL}/auth/google/disconnect`,
        { userId: user._id },
        { withCredentials: true }
      );

      if (response.data.success) {
        toast.success('📅 Calendar disconnected successfully');
        updateUser({ ...user, googleCalendarConnected: false });
      }
    } catch (error) {
      console.error('Error disconnecting calendar:', error);
      toast.error('Failed to disconnect calendar. Please try again.');
    } finally {
      setIsDisconnecting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Profile & Settings</h1>
          <p className="text-gray-400">Manage your account and preferences</p>
        </div>

        {/* Profile Overview Card */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-6 mb-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white text-2xl font-bold">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <div>
              <h2 className="text-2xl font-bold">
                {user?.firstName} {user?.lastName}
              </h2>
              <p className="text-gray-400">{user?.email}</p>
              <p className="text-sm text-purple-400 capitalize mt-1">{user?.role}</p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white/5 border border-white/10 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <Wallet className="w-8 h-8 text-green-400" />
                <div>
                  <p className="text-sm text-gray-400">Wallet Balance</p>
                  <p className="text-xl font-bold">${user?.walletBalance?.toFixed(2) || '0.00'}</p>
                </div>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <Award className="w-8 h-8 text-yellow-400" />
                <div>
                  <p className="text-sm text-gray-400">Reward Points</p>
                  <p className="text-xl font-bold">{user?.rewardPoints || 0}</p>
                </div>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <Calendar className="w-8 h-8 text-purple-400" />
                <div>
                  <p className="text-sm text-gray-400">Calendar Status</p>
                  <p className="text-xl font-bold">
                    {user?.googleCalendarConnected ? 'Connected' : 'Not Connected'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Calendar Sync Section */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Settings className="w-6 h-6 text-purple-400" />
            <h3 className="text-xl font-bold">Calendar Sync Settings</h3>
          </div>

          <div className="border-t border-white/10 pt-4">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h4 className="font-semibold text-lg mb-2">Google Calendar Integration</h4>
                <p className="text-gray-400 text-sm mb-4">
                  Automatically sync your registered events, workshops, and trips to your Google Calendar. 
                  Never miss an important event again!
                </p>

                {/* Connection Status */}
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
                    {user?.googleCalendarConnected ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-green-400" />
                        <span className="text-sm font-medium text-green-400">Connected</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 text-gray-400" />
                        <span className="text-sm font-medium text-gray-400">Not Connected</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              {user?.googleCalendarConnected ? (
                <Button
                  variant="danger"
                  size="md"
                  onClick={handleDisconnect}
                  isLoading={isDisconnecting}
                  className="flex items-center justify-center gap-2"
                >
                  <XCircle className="w-5 h-5" />
                  Disconnect Calendar
                </Button>
              ) : (
                <ConnectCalendarButton 
                  userId={user?._id} 
                  variant="primary" 
                  size="md"
                />
              )}
            </div>

            {/* Info Box */}
            {user?.googleCalendarConnected && (
              <div className="mt-4 p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                <p className="text-sm text-green-400">
                  ✅ Your calendar is connected! New event registrations will automatically appear in your Google Calendar.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Additional Settings Sections (Placeholder) */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <User className="w-6 h-6 text-purple-400" />
            <h3 className="text-xl font-bold">Account Settings</h3>
          </div>

          <div className="border-t border-white/10 pt-4 space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h4 className="font-semibold">University ID</h4>
                <p className="text-sm text-gray-400">{user?.universityId || 'Not set'}</p>
              </div>
            </div>

            <div className="flex justify-between items-center">
              <div>
                <h4 className="font-semibold">Account Status</h4>
                <p className="text-sm text-green-400 capitalize">{user?.status || 'Active'}</p>
              </div>
            </div>

            <div className="flex justify-between items-center">
              <div>
                <h4 className="font-semibold">Member Since</h4>
                <p className="text-sm text-gray-400">
                  {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
