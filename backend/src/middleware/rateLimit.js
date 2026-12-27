import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

export function createAuthRateLimiter({
  max = env.authRateLimitMax,
  windowMs = env.authRateLimitWindowMs,
} = {}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler(_req, res) {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many authentication attempts. Please wait a few minutes and try again.',
        },
      });
    },
  });
}

export const authRateLimiter = createAuthRateLimiter();
