import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { env } from '../config/env.js';
import { runMigrations } from '../db/migrate.js';
import { closePool, createPool } from '../db/pool.js';
import { createAuthRateLimiter } from '../middleware/rateLimit.js';
import { computePeriodBounds } from '../routes/reports.routes.js';
import { getTodayInTimezone } from '../utils/readingsValidation.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL || '';
const describeIfDb = testDatabaseUrl ? describe : describe.skip;

function assertIsolatedTestDatabase(connectionString) {
  const parsed = new URL(connectionString);
  const dbName = parsed.pathname.replace(/^\//, '');
  if (!dbName.endsWith('_test')) {
    throw new Error(`Refusing to run reports tests against non-test database "${dbName}".`);
  }
}

function extractCookieValue(setCookieHeaders, cookieName) {
  const header = (setCookieHeaders || []).find((entry) => entry.startsWith(`${cookieName}=`));
  if (!header) return null;
  return header.split(';')[0].slice(cookieName.length + 1);
}

function shiftDate(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

async function registerUser(app, payload) {
  const res = await request(app).post('/api/auth/register').send(payload);
  const authCookie = extractCookieValue(res.headers['set-cookie'], env.authCookieName);
  const csrfCookie = extractCookieValue(res.headers['set-cookie'], env.csrfCookieName);
  return {
    user: res.body.user,
    cookies: [`${env.authCookieName}=${authCookie}`, `${env.csrfCookieName}=${csrfCookie}`],
    csrf: csrfCookie,
  };
}

describe('computePeriodBounds calendar boundaries', () => {
  it('handles leap year February, non-leap February, and January-to-December rollover', () => {
    expect(computePeriodBounds('daily', '2026-12-27')).toEqual({
      periodStart: '2026-12-27',
      periodEnd: '2026-12-27',
    });
    expect(computePeriodBounds('mtd', '2026-12-27')).toEqual({
      periodStart: '2026-12-01',
      periodEnd: '2026-12-27',
    });
    expect(computePeriodBounds('previous_month', '2024-03-15')).toEqual({
      periodStart: '2024-02-01',
      periodEnd: '2024-02-29',
    });
    expect(computePeriodBounds('previous_month', '2025-03-15')).toEqual({
      periodStart: '2025-02-01',
      periodEnd: '2025-02-28',
    });
    expect(computePeriodBounds('previous_month', '2026-01-10')).toEqual({
      periodStart: '2025-12-01',
      periodEnd: '2025-12-31',
    });
  });
});

describeIfDb('Phase 3B Reports API (sweety_test)', () => {
  let pool;
  let app;
  const today = getTodayInTimezone(env.appTimezone);
  const tomorrow = shiftDate(today, 1);

  beforeAll(async () => {
    assertIsolatedTestDatabase(testDatabaseUrl);
    pool = createPool(testDatabaseUrl);
    await runMigrations({ pool, logger: null });
    app = createApp({
      dbPool: pool,
      authRateLimiter: createAuthRateLimiter({ max: 100, windowMs: 60_000 }),
    });
  });

  beforeEach(async () => {
    await pool.query('TRUNCATE TABLE glucose_readings, users RESTART IDENTITY CASCADE');
  });

  afterAll(async () => {
    await closePool(pool);
  });

  it('requires authentication and rejects invalid period/date/future-date queries', async () => {
    expect((await request(app).get('/api/reports/summary?period=daily')).status).toBe(401);

    const alice = await registerUser(app, {
      name: 'Alice',
      email: 'alice.rep@example.com',
      password: 'StrongPassword#R1',
    });

    const badUrls = [
      '/api/reports/summary',
      '/api/reports/summary?period=yearly',
      '/api/reports/summary?period=daily&date=2026-02-29',
      `/api/reports/summary?period=daily&date=${tomorrow}`,
    ];
    for (const url of badUrls) {
      const res = await request(app).get(url).set('Cookie', alice.cookies);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_QUERY');
    }
  });

  it('returns null stats and zero count for empty reports', async () => {
    const alice = await registerUser(app, {
      name: 'Empty User',
      email: 'empty.rep@example.com',
      password: 'StrongPassword#E1',
    });

    const res = await request(app)
      .get('/api/reports/summary?period=daily&date=2026-06-15')
      .set('Cookie', alice.cookies);

    expect(res.status).toBe(200);
    expect(res.body.report.stats).toEqual({
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    });
    expect(res.body.report.inTargetCount).toBe(0);
    expect(res.body.report.readings).toEqual([]);
    expect(res.body.report.dailyAverages).toEqual([]);
    expect(res.body.report.bySlot).toHaveLength(4);
    expect(res.body.report.bySlot.every((s) => s.count === 0 && s.average === null)).toBe(true);
  });

  it('computes accurate daily, mtd, previous_month stats, rounding, targets, leap-year bounds, and isolates users', async () => {
    const alice = await registerUser(app, {
      name: 'Alice',
      email: 'alice.calc@example.com',
      password: 'StrongPassword#A1',
    });
    const bob = await registerUser(app, {
      name: 'Bob',
      email: 'bob.calc@example.com',
      password: 'StrongPassword#B1',
    });

    // Customize Alice's fasting target to 80-110 (so 115 fasting is OUT of target for Alice)
    await request(app)
      .patch('/api/users/targets')
      .set('Cookie', alice.cookies)
      .set('X-CSRF-Token', alice.csrf)
      .send({
        targetFastingMin: 80,
        targetFastingMax: 110,
        targetPostmealMin: 80,
        targetPostmealMax: 180,
      });

    // Seed Alice readings across 2024-02 (leap month) and 2024-03
    const add = (user, readingDate, slot, valueMgDl) =>
      request(app)
        .post('/api/readings')
        .set('Cookie', user.cookies)
        .set('X-CSRF-Token', user.csrf)
        .send({ readingDate, slot, valueMgDl });

    await add(alice, '2024-02-01', 'morning_fasting', 100); // in target
    await add(alice, '2024-02-29', 'after_lunch', 160); // in target (leap day!)
    await add(alice, '2024-03-01', 'morning_fasting', 115); // OUT of target for Alice
    await add(alice, '2024-03-10', 'morning_fasting', 105); // in target
    await add(alice, '2024-03-10', 'after_breakfast', 132); // in target
    await add(alice, '2024-03-10', 'after_lunch', 124); // in target

    // Bob logs extreme value on same day — must NEVER leak into Alice's report
    await add(bob, '2024-03-10', 'after_dinner', 500);

    // 1. Daily (2024-03-10): (105 + 132 + 124) / 3 = 120.333... -> 120.3
    const daily = await request(app)
      .get('/api/reports/summary?period=daily&date=2024-03-10')
      .set('Cookie', alice.cookies);
    expect(daily.status).toBe(200);
    expect(daily.body.report.stats).toEqual({
      highest: 132,
      lowest: 105,
      average: 120.3,
      count: 3,
    });
    expect(daily.body.report.inTargetCount).toBe(3);
    expect(daily.body.report.readings.map((r) => r.slot)).toEqual([
      'morning_fasting',
      'after_breakfast',
      'after_lunch',
    ]);

    // 2. MTD (2024-03-01..2024-03-10): [115, 105, 132, 124] -> avg 119, 3 in target
    const mtd = await request(app)
      .get('/api/reports/summary?period=mtd&date=2024-03-10')
      .set('Cookie', alice.cookies);
    expect(mtd.status).toBe(200);
    expect(mtd.body.report.periodStart).toBe('2024-03-01');
    expect(mtd.body.report.periodEnd).toBe('2024-03-10');
    expect(mtd.body.report.stats).toEqual({
      highest: 132,
      lowest: 105,
      average: 119,
      count: 4,
    });
    expect(mtd.body.report.inTargetCount).toBe(3);
    expect(mtd.body.report.dailyAverages).toHaveLength(2);
    expect(mtd.body.report.dailyAverages[0]).toMatchObject({ date: '2024-03-01', average: 115 });
    expect(mtd.body.report.dailyAverages[1]).toMatchObject({ date: '2024-03-10', average: 120.3 });

    // Slot average for morning_fasting across MTD: (115 + 105) / 2 = 110
    const fastingSlot = mtd.body.report.bySlot.find((s) => s.slot === 'morning_fasting');
    expect(fastingSlot).toEqual({
      slot: 'morning_fasting',
      count: 2,
      average: 110,
      lowest: 105,
      highest: 115,
    });

    // 3. Previous month from 2024-03-15 -> leap year Feb 1..29
    const prev = await request(app)
      .get('/api/reports/summary?period=previous_month&date=2024-03-15')
      .set('Cookie', alice.cookies);
    expect(prev.status).toBe(200);
    expect(prev.body.report.periodStart).toBe('2024-02-01');
    expect(prev.body.report.periodEnd).toBe('2024-02-29');
    expect(prev.body.report.stats).toEqual({
      highest: 160,
      lowest: 100,
      average: 130,
      count: 2,
    });
    expect(prev.body.report.inTargetCount).toBe(2);

    // 4. Bob sees only his own reading
    const bobDaily = await request(app)
      .get('/api/reports/summary?period=daily&date=2024-03-10')
      .set('Cookie', bob.cookies);
    expect(bobDaily.body.report.stats).toEqual({
      highest: 500,
      lowest: 500,
      average: 500,
      count: 1,
    });
  });
});
