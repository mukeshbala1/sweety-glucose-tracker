import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { env } from '../config/env.js';
import { runMigrations } from '../db/migrate.js';
import { closePool, createPool } from '../db/pool.js';
import { createAuthRateLimiter } from '../middleware/rateLimit.js';
import { getTodayInTimezone, validateReadingInput } from '../utils/readingsValidation.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL || '';
const describeIfDb = testDatabaseUrl ? describe : describe.skip;

function assertIsolatedTestDatabase(connectionString) {
  const parsed = new URL(connectionString);
  const dbName = parsed.pathname.replace(/^\//, '');
  if (!dbName.endsWith('_test')) {
    throw new Error(`Refusing to run readings tests against non-test database "${dbName}".`);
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
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

async function registerUser(app, { name, email, password }) {
  const res = await request(app).post('/api/auth/register').send({ name, email, password });
  const authCookie = extractCookieValue(res.headers['set-cookie'], env.authCookieName);
  const csrfCookie = extractCookieValue(res.headers['set-cookie'], env.csrfCookieName);
  return {
    user: res.body.user,
    cookies: [`${env.authCookieName}=${authCookie}`, `${env.csrfCookieName}=${csrfCookie}`],
    csrf: csrfCookie,
  };
}

describeIfDb('Phase 3A Glucose Readings CRUD API (sweety_test)', () => {
  let pool;
  let app;
  const today = getTodayInTimezone(env.appTimezone);
  const yesterday = shiftDate(today, -1);
  const twoDaysAgo = shiftDate(today, -2);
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

  it('creates, retrieves, updates, and deletes readings with exact 40 and 600 bounds', async () => {
    const alice = await registerUser(app, {
      name: 'Alice',
      email: 'alice@example.com',
      password: 'StrongPassword#A1',
    });

    const createMin = await request(app)
      .post('/api/readings')
      .set('Cookie', alice.cookies)
      .set('X-CSRF-Token', alice.csrf)
      .send({
        readingDate: today,
        slot: 'morning_fasting',
        valueMgDl: 40,
        notes: '  Lower boundary check  ',
      });
    expect(createMin.status).toBe(201);
    expect(createMin.body.reading).toMatchObject({
      readingDate: today,
      slot: 'morning_fasting',
      valueMgDl: 40,
      notes: 'Lower boundary check',
    });

    const createMax = await request(app)
      .post('/api/readings')
      .set('Cookie', alice.cookies)
      .set('X-CSRF-Token', alice.csrf)
      .send({
        readingDate: today,
        slot: 'after_breakfast',
        valueMgDl: 600,
        notes: '   ',
      });
    expect(createMax.status).toBe(201);
    expect(createMax.body.reading.valueMgDl).toBe(600);
    expect(createMax.body.reading.notes).toBeNull();

    const readingId = createMin.body.reading.id;

    // GET by ID
    const getOne = await request(app)
      .get(`/api/readings/${readingId}`)
      .set('Cookie', alice.cookies);
    expect(getOne.status).toBe(200);
    expect(getOne.body.reading.id).toBe(readingId);

    // GET by date returns slot-ordered array
    const getDay = await request(app)
      .get(`/api/readings?date=${today}`)
      .set('Cookie', alice.cookies);
    expect(getDay.status).toBe(200);
    expect(getDay.body.count).toBe(2);
    expect(getDay.body.readings.map((r) => r.slot)).toEqual([
      'morning_fasting',
      'after_breakfast',
    ]);

    // PUT update
    const updated = await request(app)
      .put(`/api/readings/${readingId}`)
      .set('Cookie', alice.cookies)
      .set('X-CSRF-Token', alice.csrf)
      .send({
        readingDate: today,
        slot: 'morning_fasting',
        valueMgDl: 105,
        notes: 'Updated reading',
      });
    expect(updated.status).toBe(200);
    expect(updated.body.reading.valueMgDl).toBe(105);
    expect(updated.body.reading.notes).toBe('Updated reading');

    // DELETE
    const del = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set('Cookie', alice.cookies)
      .set('X-CSRF-Token', alice.csrf);
    expect(del.status).toBe(200);
    expect(del.body.deletedId).toBe(readingId);

    const afterDel = await request(app)
      .get(`/api/readings/${readingId}`)
      .set('Cookie', alice.cookies);
    expect(afterDel.status).toBe(404);
  });

  it('rejects missing/invalid values, decimals, invalid slots, bad calendar dates, future dates, and long notes', async () => {
    const alice = await registerUser(app, {
      name: 'Validator',
      email: 'validator@example.com',
      password: 'StrongPassword#V1',
    });

    const cases = [
      { payload: {}, fields: ['valueMgDl', 'readingDate', 'slot'] },
      { payload: { readingDate: today, slot: 'morning_fasting', valueMgDl: 39 }, fields: ['valueMgDl'] },
      { payload: { readingDate: today, slot: 'morning_fasting', valueMgDl: 601 }, fields: ['valueMgDl'] },
      { payload: { readingDate: today, slot: 'morning_fasting', valueMgDl: 120.5 }, fields: ['valueMgDl'] },
      { payload: { readingDate: today, slot: 'morning_fasting', valueMgDl: '120.5' }, fields: ['valueMgDl'] },
      { payload: { readingDate: today, slot: 'bedtime', valueMgDl: 110 }, fields: ['slot'] },
      { payload: { readingDate: '2026-02-29', slot: 'morning_fasting', valueMgDl: 110 }, fields: ['readingDate'] },
      { payload: { readingDate: '2026-04-31', slot: 'morning_fasting', valueMgDl: 110 }, fields: ['readingDate'] },
      { payload: { readingDate: tomorrow, slot: 'morning_fasting', valueMgDl: 110 }, fields: ['readingDate'] },
      {
        payload: {
          readingDate: today,
          slot: 'morning_fasting',
          valueMgDl: 110,
          notes: 'x'.repeat(281),
        },
        fields: ['notes'],
      },
    ];

    for (const testCase of cases) {
      const res = await request(app)
        .post('/api/readings')
        .set('Cookie', alice.cookies)
        .set('X-CSRF-Token', alice.csrf)
        .send(testCase.payload);
      expect(res.status).toBe(400);
      for (const field of testCase.fields) {
        expect(res.body.error.fields).toHaveProperty(field);
      }
    }

    // Invalid UUID parameter returns 400
    const badId = await request(app)
      .get('/api/readings/not-a-uuid')
      .set('Cookie', alice.cookies);
    expect(badId.status).toBe(400);
    expect(badId.body.error.code).toBe('INVALID_READING_ID');
  });

  it('prevents duplicate slots, handles concurrent submissions, caps at 4/day, and returns 409 on update conflicts', async () => {
    const alice = await registerUser(app, {
      name: 'Concurrency',
      email: 'concurrency@example.com',
      password: 'StrongPassword#C1',
    });

    const dupPayload = {
      readingDate: today,
      slot: 'morning_fasting',
      valueMgDl: 105,
    };

    const [first, second] = await Promise.all([
      request(app)
        .post('/api/readings')
        .set('Cookie', alice.cookies)
        .set('X-CSRF-Token', alice.csrf)
        .send(dupPayload),
      request(app)
        .post('/api/readings')
        .set('Cookie', alice.cookies)
        .set('X-CSRF-Token', alice.csrf)
        .send(dupPayload),
    ]);
    expect([first.status, second.status].sort()).toEqual([201, 409]);

    // Add remaining 3 valid slots (total 4/day)
    const r2 = await request(app)
      .post('/api/readings')
      .set('Cookie', alice.cookies)
      .set('X-CSRF-Token', alice.csrf)
      .send({ readingDate: today, slot: 'after_breakfast', valueMgDl: 132 });
    const r3 = await request(app)
      .post('/api/readings')
      .set('Cookie', alice.cookies)
      .set('X-CSRF-Token', alice.csrf)
      .send({ readingDate: today, slot: 'after_lunch', valueMgDl: 124 });
    const r4 = await request(app)
      .post('/api/readings')
      .set('Cookie', alice.cookies)
      .set('X-CSRF-Token', alice.csrf)
      .send({ readingDate: today, slot: 'after_dinner', valueMgDl: 118 });
    expect([r2.status, r3.status, r4.status]).toEqual([201, 201, 201]);

    // A 5th reading on the same day cannot fit any allowed slot -> 409
    const fifth = await request(app)
      .post('/api/readings')
      .set('Cookie', alice.cookies)
      .set('X-CSRF-Token', alice.csrf)
      .send({ readingDate: today, slot: 'after_dinner', valueMgDl: 120 });
    expect(fifth.status).toBe(409);
    expect(fifth.body.error.code).toBe('SLOT_ALREADY_EXISTS');

    // Update conflict: trying to move after_breakfast onto morning_fasting -> 409
    const conflict = await request(app)
      .put(`/api/readings/${r2.body.reading.id}`)
      .set('Cookie', alice.cookies)
      .set('X-CSRF-Token', alice.csrf)
      .send({ readingDate: today, slot: 'morning_fasting', valueMgDl: 130 });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe('SLOT_ALREADY_EXISTS');
  });

  it('validates date-range queries and returns ordered results', async () => {
    const alice = await registerUser(app, {
      name: 'Ranger',
      email: 'ranger@example.com',
      password: 'StrongPassword#R1',
    });

    await request(app)
      .post('/api/readings')
      .set('Cookie', alice.cookies)
      .set('X-CSRF-Token', alice.csrf)
      .send({ readingDate: twoDaysAgo, slot: 'morning_fasting', valueMgDl: 98 });
    await request(app)
      .post('/api/readings')
      .set('Cookie', alice.cookies)
      .set('X-CSRF-Token', alice.csrf)
      .send({ readingDate: yesterday, slot: 'after_lunch', valueMgDl: 126 });

    const rangeRes = await request(app)
      .get(`/api/readings?from=${twoDaysAgo}&to=${today}`)
      .set('Cookie', alice.cookies);
    expect(rangeRes.status).toBe(200);
    expect(rangeRes.body.count).toBe(2);
    expect(rangeRes.body.readings.map((r) => r.readingDate)).toEqual([yesterday, twoDaysAgo]);

    // Server-side pagination (page=1&limit=1, page=2&limit=1)
    const page1 = await request(app)
      .get(`/api/readings?from=${twoDaysAgo}&to=${today}&page=1&limit=1`)
      .set('Cookie', alice.cookies);
    expect(page1.status).toBe(200);
    expect(page1.body.count).toBe(1);
    expect(page1.body.readings[0].readingDate).toBe(yesterday);
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 1,
      total: 2,
      totalPages: 2,
      hasMore: true,
    });

    const page2 = await request(app)
      .get(`/api/readings?from=${twoDaysAgo}&to=${today}&page=2&limit=1`)
      .set('Cookie', alice.cookies);
    expect(page2.status).toBe(200);
    expect(page2.body.readings[0].readingDate).toBe(twoDaysAgo);
    expect(page2.body.pagination.hasMore).toBe(false);

    // Combined server-side slot filter + pagination totals computed after filter
    const filteredPage = await request(app)
      .get(`/api/readings?from=${twoDaysAgo}&to=${today}&slot=after_lunch&page=1&limit=12`)
      .set('Cookie', alice.cookies);
    expect(filteredPage.status).toBe(200);
    expect(filteredPage.body.count).toBe(1);
    expect(filteredPage.body.readings[0].slot).toBe('after_lunch');
    expect(filteredPage.body.pagination).toEqual({
      page: 1,
      limit: 12,
      total: 1,
      totalPages: 1,
      hasMore: false,
    });

    const badQueries = [
      '/api/readings',
      `/api/readings?from=${today}`,
      `/api/readings?from=${today}&to=${yesterday}`,
      `/api/readings?date=${today}&from=${yesterday}&to=${today}`,
      '/api/readings?date=2026-02-30',
      `/api/readings?from=${twoDaysAgo}&to=${today}&slot=bedtime&page=1&limit=12`,
      `/api/readings?from=${twoDaysAgo}&to=${today}&page=0&limit=10`,
      `/api/readings?from=${twoDaysAgo}&to=${today}&page=1&limit=101`,
    ];
    for (const url of badQueries) {
      const res = await request(app).get(url).set('Cookie', alice.cookies);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_QUERY');
    }
  });

  it('enforces auth, CSRF protection, and two-user data isolation on every endpoint', async () => {
    // Missing auth
    expect((await request(app).get(`/api/readings?date=${today}`)).status).toBe(401);
    expect((await request(app).post('/api/readings').send({})).status).toBe(401);

    const alice = await registerUser(app, {
      name: 'Alice',
      email: 'alice.iso@example.com',
      password: 'StrongPassword#A1',
    });
    const bob = await registerUser(app, {
      name: 'Bob',
      email: 'bob.iso@example.com',
      password: 'StrongPassword#B1',
    });

    // Missing CSRF rejected on POST, PUT, DELETE
    const noCsrfPost = await request(app)
      .post('/api/readings')
      .set('Cookie', alice.cookies)
      .send({ readingDate: today, slot: 'morning_fasting', valueMgDl: 105 });
    expect(noCsrfPost.status).toBe(403);

    // Alice creates a reading (ignoring any injected userId)
    const aliceCreate = await request(app)
      .post('/api/readings')
      .set('Cookie', alice.cookies)
      .set('X-CSRF-Token', alice.csrf)
      .send({
        userId: bob.user.id,
        readingDate: today,
        slot: 'morning_fasting',
        valueMgDl: 105,
      });
    expect(aliceCreate.status).toBe(201);
    const aliceReadingId = aliceCreate.body.reading.id;

    // Bob can create the exact same date+slot independently
    const bobCreate = await request(app)
      .post('/api/readings')
      .set('Cookie', bob.cookies)
      .set('X-CSRF-Token', bob.csrf)
      .send({ readingDate: today, slot: 'morning_fasting', valueMgDl: 140 });
    expect(bobCreate.status).toBe(201);

    // Bob cannot see Alice's reading in day or range queries
    const bobDay = await request(app)
      .get(`/api/readings?date=${today}`)
      .set('Cookie', bob.cookies);
    expect(bobDay.body.readings.map((r) => r.id)).toEqual([bobCreate.body.reading.id]);

    const bobRange = await request(app)
      .get(`/api/readings?from=${yesterday}&to=${today}`)
      .set('Cookie', bob.cookies);
    expect(bobRange.body.readings.map((r) => r.id)).toEqual([bobCreate.body.reading.id]);

    // Bob gets 404 on Alice's reading for GET, PUT, and DELETE
    expect(
      (await request(app).get(`/api/readings/${aliceReadingId}`).set('Cookie', bob.cookies)).status,
    ).toBe(404);

    const noCsrfPut = await request(app)
      .put(`/api/readings/${aliceReadingId}`)
      .set('Cookie', bob.cookies)
      .send({ readingDate: today, slot: 'morning_fasting', valueMgDl: 99 });
    expect(noCsrfPut.status).toBe(403);

    expect(
      (
        await request(app)
          .put(`/api/readings/${aliceReadingId}`)
          .set('Cookie', bob.cookies)
          .set('X-CSRF-Token', bob.csrf)
          .send({ readingDate: today, slot: 'morning_fasting', valueMgDl: 99 })
      ).status,
    ).toBe(404);

    const noCsrfDel = await request(app)
      .delete(`/api/readings/${aliceReadingId}`)
      .set('Cookie', bob.cookies);
    expect(noCsrfDel.status).toBe(403);

    expect(
      (
        await request(app)
          .delete(`/api/readings/${aliceReadingId}`)
          .set('Cookie', bob.cookies)
          .set('X-CSRF-Token', bob.csrf)
      ).status,
    ).toBe(404);

    // Alice's reading remains completely unchanged
    const aliceCheck = await request(app)
      .get(`/api/readings/${aliceReadingId}`)
      .set('Cookie', alice.cookies);
    expect(aliceCheck.status).toBe(200);
    expect(aliceCheck.body.reading.valueMgDl).toBe(105);
  });

  it('validates future dates across timezone boundaries accurately', () => {
    // 2026-12-27T20:00:00Z is already 2026-12-28 01:30 IST (Asia/Kolkata),
    // still 2026-12-27 in UTC and 2026-12-27 15:00 in America/New_York
    const boundaryInstant = new Date('2026-12-27T20:00:00Z');
    expect(getTodayInTimezone('Asia/Kolkata', boundaryInstant)).toBe('2026-12-28');
    expect(getTodayInTimezone('UTC', boundaryInstant)).toBe('2026-12-27');
    expect(getTodayInTimezone('America/New_York', boundaryInstant)).toBe('2026-12-27');

    const validInIst = validateReadingInput(
      { readingDate: '2026-12-28', slot: 'morning_fasting', valueMgDl: 105 },
      { timeZone: 'Asia/Kolkata', now: boundaryInstant },
    );
    expect(validInIst.valid).toBe(true);

    const futureInUtc = validateReadingInput(
      { readingDate: '2026-12-28', slot: 'morning_fasting', valueMgDl: 105 },
      { timeZone: 'UTC', now: boundaryInstant },
    );
    expect(futureInUtc.valid).toBe(false);
    expect(futureInUtc.errors).toHaveProperty('readingDate');
  });
});
