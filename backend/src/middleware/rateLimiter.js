import rateLimit from 'express-rate-limit';

/**
 * Protect API routes against burst abuse (120 requests per minute per client).
 */
export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { message: 'Too many requests, please pause briefly.' },
  },
});
