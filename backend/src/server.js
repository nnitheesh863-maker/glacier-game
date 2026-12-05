import http from 'node:http';
import { createApp } from './app.js';
import { env } from './config/environment.js';
import { getDatabase, closeDatabase } from './config/database.js';
import { createSocketServer } from './sockets/socketManager.js';
import { logger } from './utils/logger.js';

function listenWithFallback(httpServer, startPort, maxAttempts = 10) {
  return new Promise((resolve, reject) => {
    let currentPort = startPort;
    let attempts = 0;

    const onError = (err) => {
      if (err.code === 'EADDRINUSE' && attempts < maxAttempts) {
        attempts += 1;
        logger.warn(`Port ${currentPort} is already in use; trying port ${currentPort + 1}...`);
        currentPort += 1;
        httpServer.listen(currentPort);
        return;
      }
      httpServer.removeListener('error', onError);
      reject(err);
    };

    httpServer.on('error', onError);
    httpServer.once('listening', () => {
      httpServer.removeListener('error', onError);
      resolve(currentPort);
    });

    httpServer.listen(currentPort);
  });
}

async function startServer() {
  const dbState = await getDatabase();
  logger.info(`Database mode initialized: ${dbState.mode}`);

  const app = createApp({ serveStatic: true });
  const httpServer = http.createServer(app);
  const io = await createSocketServer(httpServer);
  app.set('io', io);

  const boundPort = await listenWithFallback(httpServer, env.port);
  logger.info(`Crevasse Bridge server listening at http://localhost:${boundPort}`);

  const shutdown = async (signal) => {
    logger.info(`${signal} received; shutting down gracefully...`);
    io.close();
    httpServer.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  logger.error('Fatal server startup error:', err);
  process.exit(1);
});
