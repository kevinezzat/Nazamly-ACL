import { useState, useEffect } from 'react';
import { login as apiLogin, logout as apiLogout, getCurrentUser } from '../services/authService';

/**
 * Custom Authentication Hook
 * 
 * Handles authentication state and operations
 * 
 * @example
 * const { user, login, logout, isLoading } = useAuth();
 */
const useAuth = () => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check if user is logged in on mount
  useEffect(() => {
    // Initialize auth state from localStorage (user persisted after login)
    try {
      const existing = getCurrentUser();
      if (existing) setUser(existing);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Login user
   */
  const login = async (credentials) => {
    try {
      setIsLoading(true);
      setError(null);

      const res = await apiLogin(credentials);
      if (res.success) {
        setUser(res.user);
        return { success: true, user: res.user };
      }

      setError(res.error || 'Login failed');
      return { success: false, error: res.error || 'Login failed' };
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Register user
   */
  const register = async (_userData) => {
    // Not implemented here; signup handled elsewhere
    return { success: false, error: 'Register not implemented in useAuth' };
  };

  /**
   * Logout user
   */
  const logout = async () => {
    await apiLogout();
    setUser(null);
  };

  /**
   * Update local user state
   */
  const updateUser = (userData) => {
    // If userData is a complete user object (has _id), replace entirely
    // Otherwise, merge with existing user
    const updatedUser = userData._id ? userData : { ...user, ...userData };
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  return {
    user,
    login,
    register,
    logout,
    updateUser,
    isLoading,
    error,
    isAuthenticated: !!user,
  };
};

export default useAuth;
