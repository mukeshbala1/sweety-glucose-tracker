import crypto from 'node:crypto';
import { env, isProduction } from '../config/env.js';

export function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

function getBaseCookieOptions() {
  return {
    sameSite: 'lax',
    secure: isProduction,
    path: '/',
  };
}

export function setAuthCookies(res, token) {
  const csrfToken = generateCsrfToken();

  res.cookie(env.authCookieName, token, {
    ...getBaseCookieOptions(),
    httpOnly: true,
    maxAge: env.authCookieMaxAgeMs,
  });

  res.cookie(env.csrfCookieName, csrfToken, {
    ...getBaseCookieOptions(),
    httpOnly: false,
    maxAge: env.authCookieMaxAgeMs,
  });

  return csrfToken;
}

export function ensureCsrfCookie(req, res) {
  const existing = req.cookies?.[env.csrfCookieName];
  if (typeof existing === 'string' && existing.length >= 32) {
    return existing;
  }

  const csrfToken = generateCsrfToken();
  res.cookie(env.csrfCookieName, csrfToken, {
    ...getBaseCookieOptions(),
    httpOnly: false,
    maxAge: env.authCookieMaxAgeMs,
  });
  return csrfToken;
}

export function clearAuthCookies(res) {
  res.clearCookie(env.authCookieName, {
    ...getBaseCookieOptions(),
    httpOnly: true,
  });
  res.clearCookie(env.csrfCookieName, {
    ...getBaseCookieOptions(),
    httpOnly: false,
  });
}
