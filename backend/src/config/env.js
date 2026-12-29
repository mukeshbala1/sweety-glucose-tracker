import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parseOrigins = (value) => {
  if (!value) {
    return ['http://localhost:5173'];
  }
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const parseBoolean = (value, defaultValue = false) => {
  if (value === undefined || value === '') return defaultValue;
  return ['true', '1', 'yes'].includes(String(value).toLowerCase());
};

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const parseTimeZone = (value) => {
  const candidate = (value || 'UTC').trim();
  try {
    Intl.DateTimeFormat('en-CA', { timeZone: candidate });
    return candidate;
  } catch {
    throw new Error(`Invalid APP_TIMEZONE value: "${candidate}". Use a valid IANA timezone.`);
  }
};

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  host: process.env.HOST || '0.0.0.0',
  port: parsePositiveInt(process.env.PORT, 5001),
  appName: process.env.APP_NAME || 'Sweety API',
  appTimezone: parseTimeZone(process.env.APP_TIMEZONE),
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
  databaseUrl: process.env.DATABASE_URL || '',
  directDatabaseUrl: process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL_UNPOOLED || '',
  testDatabaseUrl: process.env.TEST_DATABASE_URL || '',
  dbSsl: parseBoolean(process.env.DB_SSL, false),
  dbPoolMax: parsePositiveInt(process.env.DB_POOL_MAX, 10),
  dbIdleTimeoutMs: parsePositiveInt(process.env.DB_IDLE_TIMEOUT_MS, 30000),
  dbConnectionTimeoutMs: parsePositiveInt(process.env.DB_CONNECTION_TIMEOUT_MS, 10000),
  dbStatementTimeoutMs: parsePositiveInt(process.env.DB_STATEMENT_TIMEOUT_MS, 15000),
  bcryptSaltRounds: parsePositiveInt(process.env.BCRYPT_SALT_ROUNDS, 12),
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  authCookieName: process.env.AUTH_COOKIE_NAME || 'sweety_auth',
  csrfCookieName: process.env.CSRF_COOKIE_NAME || 'sweety_csrf',
  authCookieMaxAgeMs: parsePositiveInt(process.env.AUTH_COOKIE_MAX_AGE_MS, 7 * 24 * 60 * 60 * 1000),
  authRateLimitMax: parsePositiveInt(process.env.AUTH_RATE_LIMIT_MAX, 20),
  authRateLimitWindowMs: parsePositiveInt(process.env.AUTH_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
});

export const isProduction = env.nodeEnv === 'production';
