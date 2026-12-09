import jwt from 'jsonwebtoken';
import { env } from '../config/environment.js';
import { AppError } from './errorMiddleware.js';

/**
 * Sign a 30-day JWT identifying the registered climber.
 */
export function signPlayerToken(player) {
  return jwt.sign(
    { playerId: player.playerId, displayName: player.displayName },
    env.jwtSecret,
    { expiresIn: '30d' }
  );
}

export function optionalAuth(req, _res, next) {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    const token = header.slice(7);
    try {
      req.auth = jwt.verify(token, env.jwtSecret);
    } catch {
      // Ignore invalid optional token
    }
  }
  next();
}

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(new AppError('Authentication token required', 401));
  }
  try {
    req.auth = jwt.verify(header.slice(7), env.jwtSecret);
    return next();
  } catch {
    return next(new AppError('Invalid or expired token', 401));
  }
}
