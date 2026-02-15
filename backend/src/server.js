/**
 * Server Entry Point
 * Starts the Express server and connects to the database
 */

import app from './app.js';
import { connectDB } from './config/database.js';
import { initEventReminderJobs } from './controllers/notificationController.js';
import { initializeGymSessionScheduler, shutdownScheduler } from './jobs/pointsScheduler.js';
import { initializeSocketIO, shutdownSocketIO } from './socket/index.js';
import { socketAuthMiddleware } from './middleware/socketAuthMiddleware.js';
import { registerChatHandlers } from './socket/chatHandler.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Configuration
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

/**
 * Start the server
 */
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Initialize event reminder cron jobs
    initEventReminderJobs();
    
    // Initialize instant points scheduler for gym sessions
    await initializeGymSessionScheduler();

    // Start Express server
    const server = app.listen(PORT, () => {
      console.log('='.repeat(50));
      console.log(`🚀 Server running in ${NODE_ENV} mode`);
      console.log(`📍 Server URL: http://localhost:${PORT}`);
      console.log(`🏥 Health Check: http://localhost:${PORT}/health`);
      console.log(`📚 API Base: http://localhost:${PORT}/api`);
      console.log('='.repeat(50));
    });

    // Initialize Socket.io after server starts
    const io = initializeSocketIO(server);
    
    // Apply authentication middleware to all socket connections
    io.use(socketAuthMiddleware);
    
    // Register chat event handlers
    registerChatHandlers(io);
    
    console.log('💬 Socket.io chat handlers registered');

    // Handle server errors
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use`);
      } else {
        console.error('❌ Server error:', error);
      }
      process.exit(1);
    });

    // Graceful shutdown
    const gracefulShutdown = async (signal) => {
      console.log(`\n⚠️  Received ${signal}, closing server gracefully...`);
      
      // Shutdown points scheduler
      shutdownScheduler();
      
      // Close Socket.io connections first
      await shutdownSocketIO(io);
      
      server.close(async () => {
        console.log('🛑 HTTP server closed');
        
        // Close database connection
        try {
          await connectDB.close?.();
          console.log('🛑 Database connection closed');
        } catch (err) {
          console.error('Error closing database:', err);
        }
        
        console.log('👋 Process terminated');
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        console.error('⚠️  Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    // Listen for termination signals
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the server
startServer();
