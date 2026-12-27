import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { getPool } from '../db/pool.js';
import { verifyAuthToken } from '../utils/jwt.js';
import { formatSafeUser } from '../utils/validation.js';

export const SAFE_USER_COLUMNS = `
  id,
  name,
  email,
  target_fasting_min,
  target_fasting_max,
  target_postmeal_min,
  target_postmeal_max,
  created_at,
  updated_at
`;

function safeStringEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function requireCsrf(req, res, next) {
  const origin = req.get('origin');
  if (origin && !env.corsOrigins.includes(origin)) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'CSRF_ORIGIN_DENIED',
        message: 'Cross-origin request denied.',
      },
    });
  }

  const cookieToken = req.cookies?.[env.csrfCookieName];
  const headerToken = req.get('x-csrf-token');

  if (!cookieToken || !headerToken || !safeStringEqual(cookieToken, headerToken)) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'CSRF_INVALID',
        message: 'Invalid or missing CSRF token.',
      },
    });
  }

  return next();
}

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[env.authCookieName];
  if (!token) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'AUTH_REQUIRED',
        message: 'Authentication is required.',
      },
    });
  }

  try {
    const payload = verifyAuthToken(token);
    const pool = req.app.locals.dbPool || getPool();
    const { rows } = await pool.query(
      `SELECT ${SAFE_USER_COLUMNS} FROM users WHERE id = $1`,
      [payload.sub],
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTH_USER_NOT_FOUND',
          message: 'Your session is no longer valid. Please sign in again.',
        },
      });
    }

    req.user = formatSafeUser(rows[0]);
    return next();
  } catch (error) {
    if (error?.statusCode === 401 || error?.statusCode === 500) {
      return res.status(error.statusCode).json({
        success: false,
        error: {
          code: error.code || 'AUTH_TOKEN_INVALID',
          message: error.message,
        },
      });
    }
    return next(error);
  }
}
