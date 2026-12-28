import { env } from '../config/env.js';

export const ALLOWED_SLOTS = Object.freeze([
  'morning_fasting',
  'after_breakfast',
  'after_lunch',
  'after_dinner',
]);

export const GLUCOSE_MIN_MG_DL = 40;
export const GLUCOSE_MAX_MG_DL = 600;
export const NOTES_MAX_LENGTH = 280;

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value) {
  return typeof value === 'string' && UUID_PATTERN.test(value.trim());
}

export function getTodayInTimezone(timeZone = env.appTimezone, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const lookup = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${lookup.year}-${lookup.month}-${lookup.day}`;
}

export function isValidCalendarDate(value) {
  if (typeof value !== 'string') return false;
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;

  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);

  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

function parseStrictGlucoseInteger(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) ? value : null;
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}

export function validateReadingInput(body = {}, { timeZone = env.appTimezone, now = new Date() } = {}) {
  const errors = {};
  const today = getTodayInTimezone(timeZone, now);

  // Glucose value (required integer 40-600)
  if (body.valueMgDl === undefined || body.valueMgDl === null || body.valueMgDl === '') {
    errors.valueMgDl = 'Glucose value is required.';
  } else {
    const parsedValue = parseStrictGlucoseInteger(body.valueMgDl);
    if (parsedValue === null) {
      errors.valueMgDl = 'Glucose value must be a whole number (integer) in mg/dL.';
    } else if (parsedValue < GLUCOSE_MIN_MG_DL || parsedValue > GLUCOSE_MAX_MG_DL) {
      errors.valueMgDl = `Glucose value must be between ${GLUCOSE_MIN_MG_DL} and ${GLUCOSE_MAX_MG_DL} mg/dL.`;
    }
  }

  // Reading date (required real calendar YYYY-MM-DD, no future dates)
  const readingDate = typeof body.readingDate === 'string' ? body.readingDate.trim() : '';
  if (!readingDate) {
    errors.readingDate = 'Reading date is required.';
  } else if (!isValidCalendarDate(readingDate)) {
    errors.readingDate = 'Reading date must be a valid calendar date in YYYY-MM-DD format.';
  } else if (readingDate > today) {
    errors.readingDate = `Reading date cannot be in the future (today is ${today} in ${timeZone}).`;
  }

  // Slot (must be one of the 4 allowed slots)
  const slot = typeof body.slot === 'string' ? body.slot.trim() : '';
  if (!slot) {
    errors.slot = 'Time slot is required.';
  } else if (!ALLOWED_SLOTS.includes(slot)) {
    errors.slot = `Time slot must be one of: ${ALLOWED_SLOTS.join(', ')}.`;
  }

  // Optional notes (max 280 chars)
  let notes = null;
  if (body.notes !== undefined && body.notes !== null) {
    if (typeof body.notes !== 'string') {
      errors.notes = 'Notes must be text.';
    } else {
      const trimmedNotes = body.notes.trim();
      if (trimmedNotes.length > NOTES_MAX_LENGTH) {
        errors.notes = `Notes must be ${NOTES_MAX_LENGTH} characters or fewer.`;
      } else {
        notes = trimmedNotes.length > 0 ? trimmedNotes : null;
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      readingDate,
      slot,
      valueMgDl: parseStrictGlucoseInteger(body.valueMgDl),
      notes,
    },
  };
}

export function validateReadingQuery(query = {}) {
  const hasDate = query.date !== undefined;
  const hasFrom = query.from !== undefined;
  const hasTo = query.to !== undefined;

  if (hasDate && (hasFrom || hasTo)) {
    return {
      valid: false,
      errors: { query: 'Use either "date" OR "from" and "to", not both.' },
    };
  }

  if (!hasDate && !hasFrom && !hasTo) {
    return {
      valid: false,
      errors: { query: 'Provide either "date=YYYY-MM-DD" or both "from" and "to" query parameters.' },
    };
  }

  if (hasDate) {
    const date = typeof query.date === 'string' ? query.date.trim() : '';
    if (!isValidCalendarDate(date)) {
      return {
        valid: false,
        errors: { date: 'Query parameter "date" must be a valid calendar date (YYYY-MM-DD).' },
      };
    }
    return { valid: true, mode: 'date', date };
  }

  if (!hasFrom || !hasTo) {
    return {
      valid: false,
      errors: { query: 'Both "from" and "to" query parameters are required for a date range.' },
    };
  }

  const from = typeof query.from === 'string' ? query.from.trim() : '';
  const to = typeof query.to === 'string' ? query.to.trim() : '';
  const errors = {};

  if (!isValidCalendarDate(from)) {
    errors.from = 'Query parameter "from" must be a valid calendar date (YYYY-MM-DD).';
  }
  if (!isValidCalendarDate(to)) {
    errors.to = 'Query parameter "to" must be a valid calendar date (YYYY-MM-DD).';
  }
  if (Object.keys(errors).length === 0 && from > to) {
    errors.range = '"from" date must be earlier than or equal to "to" date.';
  }

  // Optional server-side slot filter
  let slot = null;
  if (query.slot !== undefined && query.slot !== '' && query.slot !== 'all') {
    const rawSlot = typeof query.slot === 'string' ? query.slot.trim() : '';
    if (!ALLOWED_SLOTS.includes(rawSlot)) {
      errors.slot = `Query parameter "slot" must be one of: ${ALLOWED_SLOTS.join(', ')}.`;
    } else {
      slot = rawSlot;
    }
  }

  // Optional server-side pagination parameters (page & limit)
  let page = null;
  let limit = null;
  const hasPage = query.page !== undefined && query.page !== '';
  const hasLimit = query.limit !== undefined && query.limit !== '';

  if (hasPage || hasLimit) {
    const rawPage = hasPage ? String(query.page).trim() : '1';
    const rawLimit = hasLimit ? String(query.limit).trim() : '20';

    if (!/^\d+$/.test(rawPage) || Number.parseInt(rawPage, 10) < 1) {
      errors.page = 'Query parameter "page" must be a positive integer.';
    } else {
      page = Number.parseInt(rawPage, 10);
    }

    if (!/^\d+$/.test(rawLimit) || Number.parseInt(rawLimit, 10) < 1 || Number.parseInt(rawLimit, 10) > 100) {
      errors.limit = 'Query parameter "limit" must be an integer between 1 and 100.';
    } else {
      limit = Number.parseInt(rawLimit, 10);
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, mode: 'range', from, to, slot, page, limit };
}

export function formatReading(row) {
  return {
    id: row.id,
    readingDate: row.reading_date,
    slot: row.slot,
    valueMgDl: row.value_mg_dl,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
