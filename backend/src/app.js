import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { env } from './config/environment.js';
import { getDatabase } from './config/database.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

import playerRoutes from './routes/playerRoutes.js';
import scoreRoutes from './routes/scoreRoutes.js';
import leaderboardRoutes from './routes/leaderboardRoutes.js';
import sessionRoutes from './routes/sessionRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, '../../frontend');

/**
 * Build and configure the Express application with security headers, CORS, API routes, and static serving.
 */
export function createApp({ serveStatic = true } = {}) {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false, // Allows Google Fonts & inline canvas/SVG cleanly
    })
  );

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || env.allowedOrigins.includes('*') || env.allowedOrigins.includes(origin)) {
          return cb(null, true);
        }
        return cb(null, false);
      },
      credentials: true,
    })
  );

  app.use(compression());
  app.use(express.json({ limit: '256kb' }));
  app.use('/api', apiRateLimiter);

  app.get('/api/health', async (_req, res) => {
    const dbState = await getDatabase();
    res.json({
      success: true,
      status: 'ok',
      service: 'crevasse-bridge-api',
      storage: dbState.mode,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/players', playerRoutes);
  app.use('/api/scores', scoreRoutes);
  app.use('/api/leaderboard', leaderboardRoutes);
  app.use('/api/sessions', sessionRoutes);

  if (serveStatic) {
    app.use(
      express.static(frontendDir, {
        etag: false,
        lastModified: false,
        setHeaders: (res) => {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        },
      })
    );
    app.get('/', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.sendFile(path.join(frontendDir, 'index.html'));
    });
  }

  app.get('/favicon.ico', (_req, res) => res.status(204).end());

  app.use('/api/*', notFoundHandler);
  app.use(errorHandler);

  return app;
}
