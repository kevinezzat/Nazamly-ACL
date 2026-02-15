// API endpoints
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const API_ENDPOINTS = {
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  GOOGLE_AUTH: '/auth/google',
  LOGOUT: '/auth/logout',
  REFRESH_TOKEN: '/auth/refresh',
};

// Theme colors (matching your design)
export const THEME_COLORS = {
  primary: '#8B5CF6', // Purple
  secondary: '#EC4899', // Pink
  accent: '#06B6D4', // Cyan
  background: '#0F172A', // Dark blue
  glass: 'rgba(255, 255, 255, 0.1)',
};

// Animation durations
export const ANIMATION_DURATION = {
  fast: 200,
  normal: 300,
  slow: 500,
};
