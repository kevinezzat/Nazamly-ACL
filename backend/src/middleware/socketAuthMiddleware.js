import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { USER_STATUS } from '../constants/statuses.js';

/**
 * Socket.io Authentication Middleware
 * Extracts and verifies JWT token from socket handshake
 * Attaches user object to socket for use in event handlers
 * Rejects unauthenticated connections
 */
export const socketAuthMiddleware = async (socket, next) => {
  try {
    let token = null;

    // Strategy 1: Extract token from cookies (preferred for browser clients)
    if (socket.handshake.headers.cookie) {
      const cookies = socket.handshake.headers.cookie.split('; ');
      const tokenCookie = cookies.find((cookie) => cookie.startsWith('token='));
      if (tokenCookie) {
        token = tokenCookie.split('=')[1];
      }
    }

    // Strategy 2: Extract token from auth query parameter (fallback for mobile/native clients)
    // Usage: socket.connect('http://localhost:5000?auth=<token>')
    if (!token && socket.handshake.auth && socket.handshake.auth.token) {
      token = socket.handshake.auth.token;
    }

    // Strategy 3: Extract token from query string (alternative fallback)
    if (!token && socket.handshake.query && socket.handshake.query.token) {
      token = socket.handshake.query.token;
    }

    // Reject connection if no token found
    if (!token) {
      return next(new Error('Authentication required. No token provided.'));
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch user from database
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return next(new Error('Authentication failed. User not found.'));
    }

    // Check if user account is blocked
    if (user.status === USER_STATUS.BLOCKED) {
      return next(new Error('Your account has been blocked. Please contact support.'));
    }

    // Attach user object to socket for use in event handlers
    socket.user = user;

    // Store user ID in socket for quick access
    socket.userId = user._id.toString();

    // Log successful authentication (useful for debugging)
    console.log(`✅ Socket authenticated: User ${user._id} (${user.role})`);

    // Proceed to next middleware or connection handler
    next();
  } catch (error) {
    // Handle JWT verification errors
    if (error.name === 'JsonWebTokenError') {
      return next(new Error('Invalid token format.'));
    }
    if (error.name === 'TokenExpiredError') {
      return next(new Error('Token has expired. Please login again.'));
    }

    // Log unexpected errors
    console.error('❌ Socket authentication error:', error.message);
    return next(new Error('Authentication failed.'));
  }
};

/**
 * Helper function to extract user display name based on role
 * Used for logging and debugging purposes
 * @param {Object} user - User object from database
 * @returns {string} Display name
 */
export const getUserDisplayName = (user) => {
  if (user.role === 'Vendor') {
    return user.name || 'Unknown Vendor';
  }
  if (user.firstName && user.lastName) {
    return `${user.firstName} ${user.lastName}`;
  }
  return user.name || 'Unknown User';
};
