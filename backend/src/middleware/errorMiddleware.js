import { logger } from '../utils/logger.js';
import { sendError } from '../utils/response.js';

/**
 * Operational error wrapper carrying an HTTP status code and optional details.
 */
export class AppError extends Error {
  constructor(message, statusCode = 400, details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function notFoundHandler(req, res) {
  return sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode, err.details);
  }
  logger.error('Unhandled API error:', err);
  return sendError(res, 'Internal server error', 500);
}
