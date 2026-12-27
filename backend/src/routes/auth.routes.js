import { Router } from 'express';
import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { getPool } from '../db/pool.js';
import { requireAuth, requireCsrf, SAFE_USER_COLUMNS } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { clearAuthCookies, ensureCsrfCookie, setAuthCookies } from '../utils/authCookies.js';
import { signAuthToken } from '../utils/jwt.js';
import { formatSafeUser, validateLogin, validateRegistration } from '../utils/validation.js';

// Precomputed valid bcrypt hash used strictly to equalize timing when a login email does not exist
let dummyPasswordHashPromise = null;
function getDummyPasswordHash() {
  if (!dummyPasswordHashPromise) {
    dummyPasswordHashPromise = bcrypt.hash('sweety-timing-equalizer-placeholder', env.bcryptSaltRounds);
  }
  return dummyPasswordHashPromise;
}

export function createAuthRouter({ rateLimiter = authRateLimiter } = {}) {
  const router = Router();

  router.post('/register', rateLimiter, async (req, res, next) => {
    const validation = validateRegistration(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Please correct the highlighted fields.',
          fields: validation.errors,
        },
      });
    }

    const { name, email, password } = validation.data;
    const pool = req.app.locals.dbPool || getPool();

    try {
      const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
      const { rows } = await pool.query(
        `
          INSERT INTO users (name, email, password_hash)
          VALUES ($1, $2, $3)
          RETURNING ${SAFE_USER_COLUMNS};
        `,
        [name, email, passwordHash],
      );

      const user = formatSafeUser(rows[0]);
      const token = signAuthToken(user.id);
      setAuthCookies(res, token);

      return res.status(201).json({
        success: true,
        user,
      });
    } catch (error) {
      // Unique constraint violation handles concurrent duplicate registration safely
      if (error?.code === '23505') {
        return res.status(409).json({
          success: false,
          error: {
            code: 'EMAIL_ALREADY_EXISTS',
            message: 'An account with this email address already exists.',
          },
        });
      }
      return next(error);
    }
  });

  router.post('/login', rateLimiter, async (req, res, next) => {
    const validation = validateLogin(req.body);
    if (!validation.valid) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password.',
        },
      });
    }

    const { email, password } = validation.data;
    const pool = req.app.locals.dbPool || getPool();

    try {
      const { rows } = await pool.query(
        `
          SELECT ${SAFE_USER_COLUMNS}, password_hash
          FROM users
          WHERE email = $1;
        `,
        [email],
      );

      const row = rows[0];
      const hashToCompare = row?.password_hash || (await getDummyPasswordHash());
      const passwordMatches = await bcrypt.compare(password, hashToCompare);

      if (!row || !passwordMatches) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password.',
          },
        });
      }

      const user = formatSafeUser(row);
      const token = signAuthToken(user.id);
      setAuthCookies(res, token);

      return res.status(200).json({
        success: true,
        user,
      });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/me', requireAuth, (req, res) => {
    ensureCsrfCookie(req, res);
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  });

  router.post('/logout', requireCsrf, (_req, res) => {
    clearAuthCookies(res);
    return res.status(200).json({
      success: true,
      message: 'Signed out successfully.',
    });
  });

  return router;
}

export default createAuthRouter();
