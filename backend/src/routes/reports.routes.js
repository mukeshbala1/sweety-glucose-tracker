import { Router } from 'express';
import { getPool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import {
  ALLOWED_SLOTS,
  formatReading,
  getTodayInTimezone,
  isValidCalendarDate,
} from '../utils/readingsValidation.js';
import { env } from '../config/env.js';

const router = Router();

const ALLOWED_PERIODS = Object.freeze(['daily', 'mtd', 'previous_month']);

const READING_SELECT_COLUMNS = `
  id,
  to_char(reading_date, 'YYYY-MM-DD') AS reading_date,
  slot,
  value_mg_dl,
  notes,
  created_at,
  updated_at
`;

const SLOT_ORDER_SQL = `
  CASE slot
    WHEN 'morning_fasting' THEN 1
    WHEN 'after_breakfast' THEN 2
    WHEN 'after_lunch' THEN 3
    WHEN 'after_dinner' THEN 4
    ELSE 5
  END
`;

const pad2 = (n) => String(n).padStart(2, '0');

export function computePeriodBounds(period, selectedDate) {
  const [year, month, day] = selectedDate.split('-').map((n) => Number.parseInt(n, 10));

  if (period === 'daily') {
    return { periodStart: selectedDate, periodEnd: selectedDate };
  }

  if (period === 'mtd') {
    return {
      periodStart: `${year}-${pad2(month)}-01`,
      periodEnd: selectedDate,
    };
  }

  // previous_month: entire previous calendar month (handles Jan→Dec and leap years via UTC)
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

  return {
    periodStart: `${prevYear}-${pad2(prevMonth)}-01`,
    periodEnd: `${prevYear}-${pad2(prevMonth)}-${pad2(lastDay)}`,
  };
}

function roundOneDecimal(value) {
  if (value === null || value === undefined) return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.round(num * 10) / 10;
}

function validateReportQuery(query = {}, timeZone = env.appTimezone) {
  const errors = {};
  const today = getTodayInTimezone(timeZone);

  const period = typeof query.period === 'string' ? query.period.trim().toLowerCase() : '';
  if (!period) {
    errors.period = `Query parameter "period" is required (${ALLOWED_PERIODS.join(', ')}).`;
  } else if (!ALLOWED_PERIODS.includes(period)) {
    errors.period = `Period must be one of: ${ALLOWED_PERIODS.join(', ')}.`;
  }

  let selectedDate = today;
  if (query.date !== undefined && query.date !== '') {
    const rawDate = typeof query.date === 'string' ? query.date.trim() : '';
    if (!isValidCalendarDate(rawDate)) {
      errors.date = 'Query parameter "date" must be a valid calendar date (YYYY-MM-DD).';
    } else if (rawDate > today) {
      errors.date = `Report date cannot be in the future (today is ${today} in ${timeZone}).`;
    } else {
      selectedDate = rawDate;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, period, selectedDate };
}

router.use(requireAuth);

// GET /api/reports/summary?period=daily|mtd|previous_month&date=YYYY-MM-DD
router.get('/summary', async (req, res, next) => {
  const validation = validateReportQuery(req.query);
  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_QUERY',
        message: 'Invalid report query parameters.',
        fields: validation.errors,
      },
    });
  }

  const { period, selectedDate } = validation;
  const { periodStart, periodEnd } = computePeriodBounds(period, selectedDate);
  const { fastingMin, fastingMax, postmealMin, postmealMax } = req.user.targets;
  const pool = req.app.locals.dbPool || getPool();

  try {
    // 1. Aggregate summary statistics + in-target count scoped strictly to authenticated user
    const statsQuery = pool.query(
      `
        SELECT
          COUNT(*)::int AS count,
          MAX(value_mg_dl)::int AS highest,
          MIN(value_mg_dl)::int AS lowest,
          ROUND(AVG(value_mg_dl)::numeric, 1)::float8 AS average,
          COUNT(*) FILTER (
            WHERE (slot = 'morning_fasting' AND value_mg_dl BETWEEN $4 AND $5)
               OR (slot <> 'morning_fasting' AND value_mg_dl BETWEEN $6 AND $7)
          )::int AS in_target_count
        FROM glucose_readings
        WHERE user_id = $1
          AND reading_date >= $2
          AND reading_date <= $3;
      `,
      [req.user.id, periodStart, periodEnd, fastingMin, fastingMax, postmealMin, postmealMax],
    );

    // 2. Average & count by time slot
    const bySlotQuery = pool.query(
      `
        SELECT
          slot,
          COUNT(*)::int AS count,
          ROUND(AVG(value_mg_dl)::numeric, 1)::float8 AS average,
          MIN(value_mg_dl)::int AS lowest,
          MAX(value_mg_dl)::int AS highest
        FROM glucose_readings
        WHERE user_id = $1
          AND reading_date >= $2
          AND reading_date <= $3
        GROUP BY slot;
      `,
      [req.user.id, periodStart, periodEnd],
    );

    // 3. Daily averages chronologically for charts
    const dailyAveragesQuery = pool.query(
      `
        SELECT
          to_char(reading_date, 'YYYY-MM-DD') AS date,
          COUNT(*)::int AS count,
          ROUND(AVG(value_mg_dl)::numeric, 1)::float8 AS average,
          MIN(value_mg_dl)::int AS lowest,
          MAX(value_mg_dl)::int AS highest
        FROM glucose_readings
        WHERE user_id = $1
          AND reading_date >= $2
          AND reading_date <= $3
        GROUP BY reading_date
        ORDER BY reading_date ASC;
      `,
      [req.user.id, periodStart, periodEnd],
    );

    // 4. Individual readings (for daily view list, ordered by slot)
    const readingsQuery =
      period === 'daily'
        ? pool.query(
            `
              SELECT ${READING_SELECT_COLUMNS}
              FROM glucose_readings
              WHERE user_id = $1
                AND reading_date = $2
              ORDER BY ${SLOT_ORDER_SQL};
            `,
            [req.user.id, selectedDate],
          )
        : Promise.resolve({ rows: [] });

    const [statsRes, bySlotRes, dailyRes, readingsRes] = await Promise.all([
      statsQuery,
      bySlotQuery,
      dailyAveragesQuery,
      readingsQuery,
    ]);

    const rawStats = statsRes.rows[0] || {};
    const count = rawStats.count ?? 0;

    const slotMap = new Map(bySlotRes.rows.map((row) => [row.slot, row]));
    const bySlot = ALLOWED_SLOTS.map((slot) => {
      const row = slotMap.get(slot);
      return {
        slot,
        count: row ? row.count : 0,
        average: row ? roundOneDecimal(row.average) : null,
        lowest: row ? row.lowest : null,
        highest: row ? row.highest : null,
      };
    });

    const dailyAverages = dailyRes.rows.map((row) => ({
      date: row.date,
      count: row.count,
      average: roundOneDecimal(row.average),
      lowest: row.lowest,
      highest: row.highest,
    }));

    return res.status(200).json({
      success: true,
      report: {
        period,
        selectedDate,
        periodStart,
        periodEnd,
        timezone: env.appTimezone,
        targetRanges: {
          fastingMin,
          fastingMax,
          postmealMin,
          postmealMax,
        },
        stats: {
          highest: count > 0 ? rawStats.highest : null,
          lowest: count > 0 ? rawStats.lowest : null,
          average: count > 0 ? roundOneDecimal(rawStats.average) : null,
          count,
        },
        inTargetCount: count > 0 ? rawStats.in_target_count : 0,
        bySlot,
        dailyAverages,
        readings: readingsRes.rows.map(formatReading),
      },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
