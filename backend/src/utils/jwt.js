import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const JWT_ALGORITHM = 'HS256';
export const JWT_ISSUER = 'sweety-api';
export const JWT_AUDIENCE = 'sweety-web';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET ?? env.jwtSecret;
  if (!secret || secret.length < 32) {
    const err = new Error('Server JWT configuration is missing or insufficient.');
    err.statusCode = 500;
    err.code = 'AUTH_CONFIG_ERROR';
    throw err;
  }
  return secret;
}

export function signAuthToken(userId, options = {}) {
  const secret = getJwtSecret();
  return jwt.sign({}, secret, {
    algorithm: JWT_ALGORITHM,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    subject: String(userId),
    expiresIn: options.expiresIn || env.jwtExpiresIn,
  });
}

export function verifyAuthToken(token) {
  const secret = getJwtSecret();
  try {
    const payload = jwt.verify(token, secret, {
      algorithms: [JWT_ALGORITHM],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    if (!payload?.sub || typeof payload.sub !== 'string') {
      const err = new Error('Invalid authentication token.');
      err.statusCode = 401;
      err.code = 'AUTH_TOKEN_INVALID';
      throw err;
    }

    return payload;
  } catch (error) {
    if (error?.statusCode === 401) {
      throw error;
    }
    const isExpired = error?.name === 'TokenExpiredError';
    const authError = new Error(
      isExpired ? 'Your session has expired. Please sign in again.' : 'Invalid authentication token.',
    );
    authError.statusCode = 401;
    authError.code = isExpired ? 'AUTH_TOKEN_EXPIRED' : 'AUTH_TOKEN_INVALID';
    throw authError;
  }
}
