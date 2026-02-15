import React from 'react';
import { Calendar } from 'lucide-react';
import Button from '../ui/Button';

/**
 * ConnectCalendarButton Component
 * Redirects user to Google OAuth flow to connect their calendar
 * 
 * @param {string} userId - Current user's ID
 * @param {string} variant - Button variant (default: 'primary')
 * @param {string} size - Button size (default: 'md')
 * @param {boolean} fullWidth - Whether button should be full width
 * @param {React.ReactNode} children - Custom button text (optional)
 */
const ConnectCalendarButton = ({ 
  userId, 
  variant = 'primary', 
  size = 'md', 
  fullWidth = false,
  children 
}) => {
  const handleConnect = () => {
    if (!userId) {
      console.error('User ID is required to connect Google Calendar');
      return;
    }

    // Redirect to backend OAuth initiation endpoint
    const authUrl = `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/auth/google/connect?userId=${userId}`;
    window.location.href = authUrl;
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleConnect}
      fullWidth={fullWidth}
      className="flex items-center justify-center gap-2"
    >
      <Calendar className="w-5 h-5" />
      {children || 'Connect Google Calendar'}
    </Button>
  );
};

export default ConnectCalendarButton;
