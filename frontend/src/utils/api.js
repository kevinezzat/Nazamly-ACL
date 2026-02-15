import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
  // Important: allow sending/receiving httpOnly cookies
  withCredentials: true,
});

api.interceptors.request.use(
  (config) => {
    // Attach Authorization header if token exists
    try {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // ignore storage errors
    }
    
    // If the data is FormData, remove Content-Type to let browser set it with boundary
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle common errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;
      
      // Handle specific status codes
      switch (status) {
        case 401: {
          const url = error.config?.url || '';
          const method = (error.config?.method || '').toLowerCase();

          // For wallet read endpoints (GET), let callers handle 401 without forcing logout
          const isWalletRead =
            method === 'get' && (
              url.includes('/wallet/balance') ||
              url.includes('/wallet/transactions') ||
              url.includes('/wallet/refunds') ||
              url.includes('/wallet/payments')
            );

          if (isWalletRead) {
            break;
          }

          // For other endpoints, clear auth and redirect to login
          localStorage.removeItem('user');
          localStorage.removeItem('token');

          // Avoid redirect loop if already on login page
          if (!window.location.pathname.startsWith('/login')) {
            window.location.href = '/login';
          }
          break;
        }
        case 403:
          // Forbidden
          console.error('Access forbidden:', data.message);
          break;
        case 404:
          console.error('Resource not found:', data.message);
          break;
        case 409:
          // Conflict (e.g., duplicate email)
          console.error('Conflict:', data.message);
          break;
        case 500:
          console.error('Server error:', data.message);
          break;
        default:
          console.error('API error:', data.message || 'Unknown error');
      }
      
      return Promise.reject(error.response.data);
    } else if (error.request) {
      // Request made but no response received
      console.error('Network error:', error.message);
      return Promise.reject({ message: 'Network error. Please check your connection.' });
    } else {
      // Something else happened
      console.error('Error:', error.message);
      return Promise.reject({ message: error.message });
    }
  }
);

export default api;
