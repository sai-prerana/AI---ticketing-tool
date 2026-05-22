import { Server } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { logger } from '../utils/logger';
import config from './environment';

let io: Server | null = null;

export const initializeSocket = (server: HTTPServer): Server => {
  io = new Server(server, {
    cors: {
      origin: config.frontendUrl,
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  io.on('connection', (socket) => {
    logger.info(`Client connected: ${socket.id}`);

    // Join a ticket room (to receive real-time updates for that ticket)
    socket.on('join_ticket', (ticketId: string) => {
      socket.join(`ticket:${ticketId}`);
      logger.info(`Client ${socket.id} joined ticket room: ${ticketId}`);
    });

    // Leave a ticket room
    socket.on('leave_ticket', (ticketId: string) => {
      socket.leave(`ticket:${ticketId}`);
      logger.info(`Client ${socket.id} left ticket room: ${ticketId}`);
    });

    // Join a project room (to receive all project-level events)
    socket.on('join_project', (projectId: string) => {
      socket.join(`project:${projectId}`);
      logger.info(`Client ${socket.id} joined project room: ${projectId}`);
    });

    // Leave a project room
    socket.on('leave_project', (projectId: string) => {
      socket.leave(`project:${projectId}`);
    });

    // Join user-specific room (for notifications)
    socket.on('join_user', (userId: string) => {
      socket.join(`user:${userId}`);
      logger.info(`Client ${socket.id} joined user room: ${userId}`);
    });

    // Typing indicators
    socket.on('typing.started', (data: { ticketId: string; userId: string; displayName: string }) => {
      socket.to(`ticket:${data.ticketId}`).emit('typing.started', {
        userId: data.userId,
        displayName: data.displayName,
      });
    });

    socket.on('typing.stopped', (data: { ticketId: string; userId: string }) => {
      socket.to(`ticket:${data.ticketId}`).emit('typing.stopped', {
        userId: data.userId,
      });
    });

    // Presence
    socket.on('user.online', (userId: string) => {
      socket.broadcast.emit('user.online', { userId });
    });

    socket.on('disconnect', () => {
      logger.info(`Client disconnected: ${socket.id}`);
      socket.broadcast.emit('user.offline', { socketId: socket.id });
    });
  });

  logger.info('Socket.io initialized');
  return io;
};

/**
 * Get the Socket.io server instance.
 * Use this in controllers to emit events.
 */
export const getIO = (): Server | null => {
  return io;
};

// ============================================================
// EMIT HELPER FUNCTIONS
// Used by controllers to broadcast real-time events
// ============================================================

/** Emit a ticket event to all users in the project room */
export const emitTicketEvent = (projectId: string, event: string, data: any) => {
  if (io) {
    io.to(`project:${projectId}`).emit(event, data);
  }
};

/** Emit a message event to all users in the ticket room */
export const emitMessageEvent = (ticketId: string, event: string, data: any) => {
  if (io) {
    io.to(`ticket:${ticketId}`).emit(event, data);
  }
};

/** Emit a notification to a specific user */
export const emitNotification = (userId: string, data: any) => {
  if (io) {
    io.to(`user:${userId}`).emit('notification.created', data);
  }
};

export default initializeSocket;
