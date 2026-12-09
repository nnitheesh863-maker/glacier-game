import { Server } from 'socket.io';
import { createClient } from 'redis';
import { createAdapter } from '@socket.io/redis-adapter';
import { env } from '../config/environment.js';
import { logger } from '../utils/logger.js';
import { registerGameSocketEvents } from './gameEvents.js';

/**
 * Initialize Socket.IO with optional Redis pub/sub adapter for multi-instance relay.
 */
export async function createSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.allowedOrigins.includes('*') ? '*' : env.allowedOrigins,
      methods: ['GET', 'POST'],
    },
  });

  if (env.redisUrl) {
    try {
      const pubClient = createClient({ url: env.redisUrl });
      const subClient = pubClient.duplicate();
      await Promise.all([pubClient.connect(), subClient.connect()]);
      io.adapter(createAdapter(pubClient, subClient));
      logger.info('Socket.IO Redis adapter attached for cross-instance broadcasting.');
    } catch (err) {
      logger.warn('Failed to connect Redis adapter; running single-instance Socket.IO:', err.message);
    }
  }

  const onlineClimbers = new Map();

  io.on('connection', (socket) => {
    registerGameSocketEvents(io, socket, onlineClimbers);
  });

  return io;
}
