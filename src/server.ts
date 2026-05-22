import app from './app';
import config from './config/environment';
import { connectDatabase } from './config/database';
import { initializeSocket } from './config/socket';
import { createServer } from 'http';
import './models'; // Register all Mongoose models

const PORT = config.port || 3000;

const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDatabase();
    console.log('MongoDB connected successfully');

    // Create HTTP server and attach Socket.io
    const server = createServer(app);
    initializeSocket(server);

    server.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      console.log(`Socket.io is ready for connections`);
      console.log(`Environment: ${config.nodeEnv}`);
    });

    // Handle graceful shutdown
    process.on('SIGTERM', () => {
      console.log('SIGTERM received, shutting down gracefully');
      server.close(() => {
        console.log('Server closed');
        process.exit(0);
      });
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
