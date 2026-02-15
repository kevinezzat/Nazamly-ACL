/**
 * Express Application Setup
 * Configures middleware, routes, and error handling
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

// Import routes
import authRoutes from './routes/authRoutes.js';
import eventsRoutes from './routes/eventsRoutes.js';
import vendorRoutes from './routes/vendorRoutes.js';
import userRoutes from './routes/userRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import loyaltyRoutes from './routes/loyaltyRoutes.js';
import registrationRoutes from './routes/registrationRoutes.js';
import courtRoutes from './routes/courtRoutes.js';
import gymRoutes from './routes/gymRoutes.js';
import pollRoutes from './routes/PollRoutes.js';
import voteRoutes from './routes/voteRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import favoriteRoutes from './routes/favoriteRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import walletRoutes from './routes/walletRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import rewardPointsRoutes from './routes/rewardPointsRoutes.js';
import calendarRoutes from './routes/calendarRoutes.js';
import waitlistRoutes from './routes/waitlistRoutes.js';
// import webhookRoutes from './routes/webhookRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import usheringRoutes from './routes/usheringRoutes.js';
import matchRequestRoutes from './routes/matchRequestRoutes.js';
// Load environment variables
dotenv.config();

// Create Express app
const app = express();

// Rate limiting defaults (fallback if env vars missing)
const RATE_LIMIT_WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100;

// Trust proxy (important for rate limiting behind reverse proxy)
app.set('trust proxy', 1);

// ==================== Security Middleware ====================

// Helmet - Set security-related HTTP headers
app.use(helmet());
// Using RATE_LIMIT_WINDOW_MS and RATE_LIMIT_MAX_REQUESTS defined above

// CORS - Enable Cross-Origin Resource Sharing
const devOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173', // Vite preview
  'http://127.0.0.1:4173'
];
const allowedOrigins = process.env.CLIENT_URL
  ? [...devOrigins, process.env.CLIENT_URL]
  : devOrigins;
const corsOptions = {
  origin: function (origin, callback) {
    // Allow non-browser or same-origin requests (no origin)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS')); 
  },
  credentials: true, // Allow cookies
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// Rate Limiting - Prevent abuse
const limiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS, // 15 minutes
  max: RATE_LIMIT_MAX_REQUESTS, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});
app.use('/api/', limiter);

// ==================== General Middleware ====================

// IMPORTANT: Webhook routes MUST be mounted BEFORE express.json()
// Stripe webhook requires raw body for signature verification
// TODO: Uncomment when ready to enable Stripe webhooks
// app.use('/api/webhooks', webhookRoutes);

// Body Parser - Parse JSON and URL-encoded bodies
// Skip parsing for GET and HEAD requests to avoid issues with query parameters
app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    return next();
  }
  express.json({ limit: '10mb' })(req, res, next);
});

app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    return next();
  }
  express.urlencoded({ extended: true, limit: '10mb' })(req, res, next);
});

// Cookie Parser - Parse cookies
app.use(cookieParser());

// Compression - Compress responses
app.use(compression());

// Morgan - HTTP request logger (only in development)
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// ==================== Routes ====================

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/vendor', vendorRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/loyalty', loyaltyRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/courts', courtRoutes);
app.use('/api/gym', gymRoutes);
app.use('/api/polls', pollRoutes);
app.use('/api/votes', voteRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/match-requests', matchRequestRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/ushering', usheringRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/reward-points', rewardPointsRoutes);
// Mount calendar routes under both paths to support frontend calls using either base
app.use('/auth/google', calendarRoutes);
app.use('/api/auth/google', calendarRoutes);
app.use('/api/waitlist', waitlistRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.status(200).json({ 
    message: 'Welcome to Nazamly API',
    version: '1.0.0',
    documentation: '/api/docs'
  });
});

// ==================== Error Handling ====================

// 404 Handler - Route not found
app.use((req, res, next) => {
  res.status(404).json({ 
    message: 'Route not found',
    path: req.originalUrl
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Error:', err);

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    return res.status(400).json({ 
      message: 'Validation Error',
      errors: Object.values(err.errors).map(e => e.message)
    });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(409).json({ 
      message: `${field} already exists`,
      field: field
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ message: 'Invalid token' });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ message: 'Token expired' });
  }

  // Multer file upload errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File size too large' });
    }
    return res.status(400).json({ message: err.message });
  }

  // Default error
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  
  res.status(statusCode).json({ 
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

export default app;
