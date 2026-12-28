export const BCRYPT_MAX_PASSWORD_BYTES = 72;
export const MIN_PASSWORD_LENGTH = 8;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

export function validateRegistration(body = {}) {
  const errors = {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name) {
    errors.name = 'Full name is required.';
  } else if (name.length > 100) {
    errors.name = 'Full name must be 100 characters or fewer.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (email.length > 255 || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  const passwordBytes = Buffer.byteLength(password, 'utf8');
  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  } else if (passwordBytes > BCRYPT_MAX_PASSWORD_BYTES) {
    errors.password = `Password must not exceed ${BCRYPT_MAX_PASSWORD_BYTES} UTF-8 bytes.`;
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, data: { name, email, password } };
}

export function validateLogin(body = {}) {
  const errors = {};
  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_PASSWORD_BYTES) {
    errors.password = `Password must not exceed ${BCRYPT_MAX_PASSWORD_BYTES} UTF-8 bytes.`;
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, data: { email, password } };
}

function parseStrictInteger(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) ? value : null;
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}

export function validateTargets(body = {}) {
  const errors = {};

  const fastingMin = parseStrictInteger(body.targetFastingMin);
  const fastingMax = parseStrictInteger(body.targetFastingMax);
  const postmealMin = parseStrictInteger(body.targetPostmealMin);
  const postmealMax = parseStrictInteger(body.targetPostmealMax);

  if (fastingMin === null || fastingMin < 40 || fastingMin > 200) {
    errors.targetFastingMin = 'Fasting minimum must be a whole number between 40 and 200 mg/dL.';
  }
  if (fastingMax === null || fastingMax < 60 || fastingMax > 400) {
    errors.targetFastingMax = 'Fasting maximum must be a whole number between 60 and 400 mg/dL.';
  }
  if (fastingMin !== null && fastingMax !== null && fastingMin >= fastingMax) {
    errors.targetFastingMax = 'Fasting maximum must be greater than fasting minimum.';
  }

  if (postmealMin === null || postmealMin < 40 || postmealMin > 200) {
    errors.targetPostmealMin = 'After-meal minimum must be a whole number between 40 and 200 mg/dL.';
  }
  if (postmealMax === null || postmealMax < 60 || postmealMax > 400) {
    errors.targetPostmealMax = 'After-meal maximum must be a whole number between 60 and 400 mg/dL.';
  }
  if (postmealMin !== null && postmealMax !== null && postmealMin >= postmealMax) {
    errors.targetPostmealMax = 'After-meal maximum must be greater than after-meal minimum.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      targetFastingMin: fastingMin,
      targetFastingMax: fastingMax,
      targetPostmealMin: postmealMin,
      targetPostmealMax: postmealMax,
    },
  };
}

import { env } from '../config/env.js';
import { getTodayInTimezone } from './readingsValidation.js';

export function formatSafeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    timezone: env.appTimezone,
    today: getTodayInTimezone(env.appTimezone),
    targets: {
      fastingMin: row.target_fasting_min,
      fastingMax: row.target_fasting_max,
      postmealMin: row.target_postmeal_min,
      postmealMax: row.target_postmeal_max,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
