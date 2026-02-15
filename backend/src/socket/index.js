import { Server } from 'socket.io';

// Store the Socket.io instance globally
let ioInstance = null;

/**
 * Initialize Socket.io Server
 * Creates and configures Socket.io instance with CORS and authentication
 * @param {http.Server} httpServer - HTTP server instance from server.js
 * @returns {Server} Configured Socket.io server instance
 */
export const initializeSocketIO = (httpServer) => {
  console.log('🔌 Initializing Socket.io server...');

  // Create Socket.io server with configuration
  const io = new Server(httpServer, {
    cors: {
      // Match CORS configuration from Express app
      origin: [
        'http://localhost:5173', // Vite dev server
        'http://localhost:4173', // Vite preview
        'http://127.0.0.1:5173',
        'http://127.0.0.1:4173',
        process.env.FRONTEND_URL, // Production frontend URL
      ].filter(Boolean), // Remove undefined values
      credentials: true, // Allow cookies and authorization headers
      methods: ['GET', 'POST'], // Allowed HTTP methods for WebSocket upgrade
    },
    // Connection options
    pingTimeout: 60000, // 60 seconds before considering connection lost
    pingInterval: 25000, // 25 seconds between ping packets
    // Transport options
    transports: ['websocket', 'polling'], // Support both WebSocket and long-polling
    // Allow upgrades from polling to WebSocket
    allowUpgrades: true,
  });

  // Connection event logging
  io.on('connection', (socket) => {
    console.log(`✅ Client connected: Socket ID ${socket.id}, User ID: ${socket.userId}`);

    // Log disconnections
    socket.on('disconnect', (reason) => {
      console.log(`❌ Client disconnected: Socket ID ${socket.id}, Reason: ${reason}`);
    });
  });

  // Error handling for the Socket.io server
  io.on('error', (error) => {
    console.error('❌ Socket.io server error:', error);
  });

  console.log('✅ Socket.io server initialized successfully');

  // Store the instance globally
  ioInstance = io;

  return io;
};

/**
 * Get the Socket.io instance
 * @returns {Server|null} Socket.io server instance or null if not initialized
 */
export const getSocketIO = () => {
  return ioInstance;
};

/**
 * Graceful Socket.io Shutdown
 * Closes all connections and cleans up resources
 * @param {Server} io - Socket.io server instance
 * @returns {Promise<void>}
 */
export const shutdownSocketIO = async (io) => {
  console.log('🔌 Shutting down Socket.io server...');

  return new Promise((resolve) => {
    // Close all socket connections
    io.close(() => {
      console.log('✅ Socket.io server closed successfully');
      ioInstance = null; // Clear the global instance
      resolve();
    });
  });
};
