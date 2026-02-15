import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ROLES } from '../constants/roles.js';
import { USER_STATUS } from '../constants/statuses.js';

export const authenticate = async (req, res, next) => {
  try {
    let token;
    // Try cookie first
    if (req.cookies && req.cookies.token) token = req.cookies.token;
    // Then Authorization header
    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) return res.status(401).json({ message: 'Authentication required' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    if (!user) return res.status(401).json({ message: 'User not found' });

    // Check if user is blocked (Requirement 19)
    if (user.status === USER_STATUS.BLOCKED) {
      return res.status(403).json({ message: 'Your account has been blocked. Please contact support.' });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('Auth error:', err.message);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

export const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Authentication required' });
  if (allowedRoles.length === 0) return next();
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Forbidden: ' + req.user.role });
  }
  next();
};

// Optional authentication - attaches user if token exists, but doesn't fail if missing
export const optionalAuthenticate = async (req, res, next) => {
  try {
    let token;
    // Try cookie first
    if (req.cookies && req.cookies.token) token = req.cookies.token;
    // Then Authorization header
    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // If no token, continue without user
    if (!token) {
      req.user = null;
      return next();
    }

    // Verify token and attach user if valid
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    // If user exists and not blocked, attach to request
    if (user && user.status !== USER_STATUS.BLOCKED) {
      req.user = user;
    } else {
      req.user = null;
    }

    next();
  } catch (err) {
    // Token invalid/expired - continue without user
    req.user = null;
    next();
  }
};
