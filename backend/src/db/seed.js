import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { closePool, createPool } from './pool.js';

const __filename = fileURLToPath(import.meta.url);

export const DEMO_USER_DEFAULT_EMAIL = 'demo@sweety.local';
export const DEMO_USER_DEFAULT_NAME = 'Maya Demo';

const SLOTS = ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner'];

const formatDate = (year, monthIndex, day) => {
  const y = String(year);
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export function getTodayParts(timeZone = env.appTimezone, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const lookup = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    year: Number.parseInt(lookup.year, 10),
    monthIndex: Number.parseInt(lookup.month, 10) - 1,
    day: Number.parseInt(lookup.day, 10),
  };
}

/**
 * Generates synthetic, non-patient glucose readings for:
 * - Full previous calendar month (all days)
 * - Current calendar month up to today
 * Today specifically has 3 logged readings (105, 132, 124) and NO dinner reading.
 */
export function buildDemoReadings({ timeZone = env.appTimezone, now = new Date() } = {}) {
  const today = getTodayParts(timeZone, now);
  const todayStr = formatDate(today.year, today.monthIndex, today.day);

  const prevMonthYear = today.monthIndex === 0 ? today.year - 1 : today.year;
  const prevMonthIndex = today.monthIndex === 0 ? 11 : today.monthIndex - 1;
  const prevMonthDays = new Date(Date.UTC(prevMonthYear, prevMonthIndex + 1, 0)).getUTCDate();

  const readings = [];

  const syntheticValue = (day, slotIndex, monthOffset) => {
    const wave = Math.round(Math.sin((day + monthOffset * 5 + slotIndex * 2) * 0.65) * 9);
    const bases = [101, 136, 126, 122];
    const value = bases[slotIndex] + wave + ((day + slotIndex) % 5) - 2;
    return Math.min(185, Math.max(82, value));
  };

  // Previous calendar month (full month for previous-month reports)
  for (let day = 1; day <= prevMonthDays; day += 1) {
    const dateStr = formatDate(prevMonthYear, prevMonthIndex, day);
    SLOTS.forEach((slot, slotIndex) => {
      // Leave one occasional dinner reading unlogged mid-month for realism
      if (day === 14 && slot === 'after_dinner') return;
      readings.push({
        readingDate: dateStr,
        slot,
        valueMgDl: syntheticValue(day, slotIndex, 0),
        notes: 'Synthetic demo reading (previous month)',
      });
    });
  }

  // Current calendar month up to yesterday
  for (let day = 1; day < today.day; day += 1) {
    const dateStr = formatDate(today.year, today.monthIndex, day);
    SLOTS.forEach((slot, slotIndex) => {
      if (day === 9 && slot === 'after_lunch') return;
      readings.push({
        readingDate: dateStr,
        slot,
        valueMgDl: syntheticValue(day, slotIndex, 1),
        notes: 'Synthetic demo reading (current month)',
      });
    });
  }

  // Today: exactly 3 logged readings and missing after_dinner slot
  readings.push(
    {
      readingDate: todayStr,
      slot: 'morning_fasting',
      valueMgDl: 105,
      notes: 'Synthetic demo fasting reading',
    },
    {
      readingDate: todayStr,
      slot: 'after_breakfast',
      valueMgDl: 132,
      notes: 'Synthetic demo post-breakfast reading',
    },
    {
      readingDate: todayStr,
      slot: 'after_lunch',
      valueMgDl: 124,
      notes: 'Synthetic demo post-lunch reading',
    },
  );

  return { readings, todayStr, prevMonthDays };
}

export async function seedDatabase({
  pool,
  email = process.env.DEMO_SEED_EMAIL || DEMO_USER_DEFAULT_EMAIL,
  name = process.env.DEMO_SEED_NAME || DEMO_USER_DEFAULT_NAME,
  password = process.env.DEMO_SEED_PASSWORD || '',
  timeZone = env.appTimezone,
  now = new Date(),
  logger = console,
} = {}) {
  if (!password) {
    throw new Error(
      'DEMO_SEED_PASSWORD is required to seed the demo user. Set it in backend/.env or pass it in the environment.',
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = name.trim();
  const ownsPool = !pool;
  const activePool = pool || createPool(env.databaseUrl);
  const client = await activePool.connect();

  try {
    const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
    await client.query('BEGIN');

    // Idempotent user upsert — preserves existing personal target preferences on re-seed
    const userResult = await client.query(
      `
        INSERT INTO users (name, email, password_hash)
        VALUES ($1, $2, $3)
        ON CONFLICT (email) DO UPDATE
          SET name = EXCLUDED.name
        RETURNING id, email, name;
      `,
      [normalizedName, normalizedEmail, passwordHash],
    );
    const user = userResult.rows[0];

    const { readings, todayStr } = buildDemoReadings({ timeZone, now });
    let insertedCount = 0;

    for (const reading of readings) {
      const insertResult = await client.query(
        `
          INSERT INTO glucose_readings (user_id, reading_date, slot, value_mg_dl, notes)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (user_id, reading_date, slot) DO NOTHING
          RETURNING id;
        `,
        [user.id, reading.readingDate, reading.slot, reading.valueMgDl, reading.notes],
      );
      insertedCount += insertResult.rowCount || 0;
    }

    await client.query('COMMIT');

    const totalResult = await client.query(
      'SELECT COUNT(*)::int AS total FROM glucose_readings WHERE user_id = $1',
      [user.id],
    );

    const summary = {
      userEmail: user.email,
      today: todayStr,
      attempted: readings.length,
      inserted: insertedCount,
      skipped: readings.length - insertedCount,
      totalForUser: totalResult.rows[0]?.total ?? 0,
    };

    logger?.log?.(
      `[seed] Demo user ${summary.userEmail} — inserted: ${summary.inserted}, skipped: ${summary.skipped}, total: ${summary.totalForUser}, today (${summary.today}) missing dinner slot`,
    );

    return summary;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    if (ownsPool) {
      await closePool(activePool);
    }
  }
}

export async function resetDemoPassword({
  pool,
  email = process.env.DEMO_SEED_EMAIL || DEMO_USER_DEFAULT_EMAIL,
  password = process.env.DEMO_SEED_PASSWORD || '',
  logger = console,
} = {}) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo password reset is disabled in production.');
  }

  if (!password) {
    throw new Error(
      'DEMO_SEED_PASSWORD is required to reset the demo password. Set it in backend/.env.',
    );
  }

  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('DEMO_SEED_PASSWORD exceeds bcrypt\'s 72-byte limit.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const ownsPool = !pool;
  const activePool = pool || createPool(env.databaseUrl);
  const client = await activePool.connect();

  try {
    const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
    const result = await client.query(
      `
        UPDATE users
        SET password_hash = $1
        WHERE email = $2
        RETURNING id, email;
      `,
      [passwordHash, normalizedEmail],
    );

    if (result.rowCount === 0) {
      throw new Error(
        `Demo user "${normalizedEmail}" was not found. Run "npm run db:seed" first.`,
      );
    }

    const readingCountRes = await client.query(
      'SELECT COUNT(*)::int AS total FROM glucose_readings WHERE user_id = $1',
      [result.rows[0].id],
    );
    const preservedReadings = readingCountRes.rows[0]?.total ?? 0;

    logger?.log?.(
      `[seed] Updated password hash for ${result.rows[0].email} (preserved ${preservedReadings} readings).`,
    );

    return {
      userEmail: result.rows[0].email,
      preservedReadings,
    };
  } finally {
    client.release();
    if (ownsPool) {
      await closePool(activePool);
    }
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const isResetPassword = process.argv.includes('--reset-password');
  const action = isResetPassword ? resetDemoPassword() : seedDatabase();
  action.catch((error) => {
    // eslint-disable-next-line no-console
    console.error('[seed] Error:', error.message);
    process.exitCode = 1;
  });
}
