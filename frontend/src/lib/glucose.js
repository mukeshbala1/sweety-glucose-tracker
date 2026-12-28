import { Coffee, Moon, Sunrise, Utensils } from 'lucide-react';

export const READING_SLOTS = Object.freeze([
  {
    key: 'morning_fasting',
    label: 'Morning (fasting)',
    shortLabel: 'Fasting',
    icon: Sunrise,
    isFasting: true,
    accentClass: 'bg-amber-50 text-amber-700',
  },
  {
    key: 'after_breakfast',
    label: 'After breakfast',
    shortLabel: 'Breakfast',
    icon: Coffee,
    isFasting: false,
    accentClass: 'bg-rosewash-100 text-ruby-600',
  },
  {
    key: 'after_lunch',
    label: 'After lunch',
    shortLabel: 'Lunch',
    icon: Utensils,
    isFasting: false,
    accentClass: 'bg-rosewash-100 text-ruby-700',
  },
  {
    key: 'after_dinner',
    label: 'After dinner',
    shortLabel: 'Dinner',
    icon: Moon,
    isFasting: false,
    accentClass: 'bg-berry-200/45 text-berry-700',
  },
]);

export const SLOT_MAP = Object.fromEntries(READING_SLOTS.map((slot) => [slot.key, slot]));

export const GLUCOSE_MIN = 40;
export const GLUCOSE_MAX = 600;
export const NOTES_MAX_LENGTH = 280;

const DEFAULT_FRONTEND_TIMEZONE = import.meta.env.VITE_APP_TIMEZONE || '';

export function getTodayDateString(now = new Date(), timeZone = DEFAULT_FRONTEND_TIMEZONE) {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(now);
      const lookup = Object.fromEntries(parts.map((part) => [part.type, part.value]));
      return `${lookup.year}-${lookup.month}-${lookup.day}`;
    } catch {
      // Fall through to local date if invalid timezone string supplied
    }
  }
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
  const [y, m, d] = dateStr.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function formatShortDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
  const [y, m, d] = dateStr.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(dt);
}

export function shiftDateString(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getInitials(name) {
  if (!name || typeof name !== 'string') return 'S';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function isReadingInTarget(reading, targets) {
  if (!reading || !targets) return null;
  const isFasting = reading.slot === 'morning_fasting';
  const min = isFasting ? targets.fastingMin : targets.postmealMin;
  const max = isFasting ? targets.fastingMax : targets.postmealMax;
  return reading.valueMgDl >= min && reading.valueMgDl <= max;
}

export function getReadingStatus(reading, targets) {
  if (!reading || !targets) return null;
  const isFasting = reading.slot === 'morning_fasting';
  const min = isFasting ? targets.fastingMin : targets.postmealMin;
  const max = isFasting ? targets.fastingMax : targets.postmealMax;
  if (reading.valueMgDl < min) return { label: 'Below target', tone: 'caution' };
  if (reading.valueMgDl > max) return { label: 'Above target', tone: 'high' };
  return { label: 'In target', tone: 'target' };
}

export function validateReadingForm(values, { today = getTodayDateString() } = {}) {
  const errors = {};

  const rawDate = typeof values.readingDate === 'string' ? values.readingDate.trim() : '';
  if (!rawDate || !/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    errors.readingDate = 'Please choose a valid date.';
  } else if (rawDate > today) {
    errors.readingDate = 'Future dates are not allowed.';
  }

  if (!SLOT_MAP[values.slot]) {
    errors.slot = 'Please select a valid time slot.';
  }

  const rawValue = String(values.valueMgDl ?? '').trim();
  if (!rawValue) {
    errors.valueMgDl = 'Glucose value is required.';
  } else if (!/^\d+$/.test(rawValue)) {
    errors.valueMgDl = 'Enter a whole number without decimals.';
  } else {
    const num = Number.parseInt(rawValue, 10);
    if (num < GLUCOSE_MIN || num > GLUCOSE_MAX) {
      errors.valueMgDl = `Enter a whole number between ${GLUCOSE_MIN} and ${GLUCOSE_MAX} mg/dL.`;
    }
  }

  const notes = typeof values.notes === 'string' ? values.notes : '';
  if (notes.trim().length > NOTES_MAX_LENGTH) {
    errors.notes = `Notes must be ${NOTES_MAX_LENGTH} characters or fewer.`;
  }

  return errors;
}
