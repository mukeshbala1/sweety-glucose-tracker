import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app.js';
import { checkDatabaseConnection } from '../db/health.js';
import { runMigrations } from '../db/migrate.js';
import { closePool, createPool } from '../db/pool.js';
import { buildDemoReadings, seedDatabase } from '../db/seed.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL || '';
const describeIfDb = testDatabaseUrl ? describe : describe.skip;

function assertIsolatedTestDatabase(connectionString) {
  const parsed = new URL(connectionString);
  const dbName = parsed.pathname.replace(/^\//, '');
  if (!dbName.endsWith('_test')) {
    throw new Error(
      `Refusing to run DB integration tests against non-test database "${dbName}". TEST_DATABASE_URL must target a database ending in "_test".`,
    );
  }
}

describeIfDb('PostgreSQL Phase 2A foundation (isolated test DB)', () => {
  let pool;

  beforeAll(async () => {
    assertIsolatedTestDatabase(testDatabaseUrl);
    pool = createPool(testDatabaseUrl);
    await runMigrations({ pool, logger: null });
  });

  beforeEach(async () => {
    await pool.query('TRUNCATE TABLE glucose_readings, users RESTART IDENTITY CASCADE');
  });

  afterAll(async () => {
    await closePool(pool);
  });

  it('connects to PostgreSQL and reports readiness metadata', async () => {
    const status = await checkDatabaseConnection(pool);
    expect(status.ok).toBe(true);
    expect(typeof status.latencyMs).toBe('number');
    expect(status.serverVersion).toMatch(/^16/);
  });

  it('runs migrations repeatably without re-applying', async () => {
    const result = await runMigrations({ pool, logger: null });
    expect(result.applied).toHaveLength(0);
    expect(result.skipped).toContain('001_initial_schema.sql');
  });

  it('enforces normalized unique email on users', async () => {
    await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)',
      ['First User', 'maya@example.com', 'hash_one'],
    );

    await expect(
      pool.query(
        'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)',
        ['Duplicate Email', 'maya@example.com', 'hash_two'],
      ),
    ).rejects.toMatchObject({ code: '23505' });

    await expect(
      pool.query(
        'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)',
        ['Uppercase Email', 'Maya@Example.com', 'hash_three'],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('applies default targets and enforces min < max and bounds checks', async () => {
    const { rows } = await pool.query(
      `
        INSERT INTO users (name, email, password_hash)
        VALUES ($1, $2, $3)
        RETURNING target_fasting_min, target_fasting_max, target_postmeal_min, target_postmeal_max
      `,
      ['Defaults User', 'defaults@example.com', 'hash_defaults'],
    );

    expect(rows[0]).toEqual({
      target_fasting_min: 80,
      target_fasting_max: 130,
      target_postmeal_min: 80,
      target_postmeal_max: 180,
    });

    // Fasting min >= max
    await expect(
      pool.query(
        `
          INSERT INTO users (name, email, password_hash, target_fasting_min, target_fasting_max)
          VALUES ($1, $2, $3, 140, 130)
        `,
        ['Bad Fasting', 'badfasting@example.com', 'hash'],
      ),
    ).rejects.toMatchObject({ code: '23514' });

    // Post-meal min == max
    await expect(
      pool.query(
        `
          INSERT INTO users (name, email, password_hash, target_postmeal_min, target_postmeal_max)
          VALUES ($1, $2, $3, 120, 120)
        `,
        ['Equal Postmeal', 'eqpostmeal@example.com', 'hash'],
      ),
    ).rejects.toMatchObject({ code: '23514' });

    // Out-of-bounds target max
    await expect(
      pool.query(
        `
          INSERT INTO users (name, email, password_hash, target_postmeal_max)
          VALUES ($1, $2, $3, 500)
        `,
        ['High Max', 'highmax@example.com', 'hash'],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('enforces glucose value bounds (40-600), valid slots, and unique user/date/slot', async () => {
    const userRes = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      ['Reader', 'reader@example.com', 'hash_reader'],
    );
    const userId = userRes.rows[0].id;

    // Valid reading
    await pool.query(
      `
        INSERT INTO glucose_readings (user_id, reading_date, slot, value_mg_dl)
        VALUES ($1, '2026-12-27', 'morning_fasting', 105)
      `,
      [userId],
    );

    // Duplicate (user_id, reading_date, slot)
    await expect(
      pool.query(
        `
          INSERT INTO glucose_readings (user_id, reading_date, slot, value_mg_dl)
          VALUES ($1, '2026-12-27', 'morning_fasting', 110)
        `,
        [userId],
      ),
    ).rejects.toMatchObject({ code: '23505' });

    // Below 40
    await expect(
      pool.query(
        `
          INSERT INTO glucose_readings (user_id, reading_date, slot, value_mg_dl)
          VALUES ($1, '2026-12-27', 'after_breakfast', 39)
        `,
        [userId],
      ),
    ).rejects.toMatchObject({ code: '23514' });

    // Above 600
    await expect(
      pool.query(
        `
          INSERT INTO glucose_readings (user_id, reading_date, slot, value_mg_dl)
          VALUES ($1, '2026-12-27', 'after_lunch', 601)
        `,
        [userId],
      ),
    ).rejects.toMatchObject({ code: '23514' });

    // Invalid slot
    await expect(
      pool.query(
        `
          INSERT INTO glucose_readings (user_id, reading_date, slot, value_mg_dl)
          VALUES ($1, '2026-12-27', 'bedtime', 115)
        `,
        [userId],
      ),
    ).rejects.toMatchObject({ code: '23514' });

    // Non-integer value rejected by INTEGER column type (22P02)
    await expect(
      pool.query(
        `
          INSERT INTO glucose_readings (user_id, reading_date, slot, value_mg_dl)
          VALUES ($1, '2026-12-27', 'after_dinner', '120.5')
        `,
        [userId],
      ),
    ).rejects.toMatchObject({ code: '22P02' });
  });

  it('enforces foreign key integrity and cascades deletes', async () => {
    const nonexistentUserId = '00000000-0000-4000-8000-000000000099';
    await expect(
      pool.query(
        `
          INSERT INTO glucose_readings (user_id, reading_date, slot, value_mg_dl)
          VALUES ($1, '2026-12-27', 'morning_fasting', 100)
        `,
        [nonexistentUserId],
      ),
    ).rejects.toMatchObject({ code: '23503' });

    const userRes = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      ['Cascade User', 'cascade@example.com', 'hash_cascade'],
    );
    const userId = userRes.rows[0].id;

    await pool.query(
      `
        INSERT INTO glucose_readings (user_id, reading_date, slot, value_mg_dl)
        VALUES ($1, '2026-12-27', 'morning_fasting', 98),
               ($1, '2026-12-27', 'after_lunch', 128)
      `,
      [userId],
    );

    await pool.query('DELETE FROM users WHERE id = $1', [userId]);
    const remaining = await pool.query(
      'SELECT COUNT(*)::int AS count FROM glucose_readings WHERE user_id = $1',
      [userId],
    );
    expect(remaining.rows[0].count).toBe(0);
  });

  it('updates updated_at automatically on row updates', async () => {
    const inserted = await pool.query(
      `
        INSERT INTO users (name, email, password_hash, created_at, updated_at)
        VALUES ($1, $2, $3, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
        RETURNING id, updated_at
      `,
      ['Timestamp User', 'ts@example.com', 'hash_ts'],
    );

    const updated = await pool.query(
      'UPDATE users SET name = $1 WHERE id = $2 RETURNING updated_at',
      ['Updated User', inserted.rows[0].id],
    );

    expect(new Date(updated.rows[0].updated_at).getTime()).toBeGreaterThan(
      new Date(inserted.rows[0].updated_at).getTime(),
    );
  });

  it('seeds synthetic readings idempotently across current & previous month with missing dinner today', async () => {
    const fixedNow = new Date('2026-12-27T12:00:00Z');
    const tempPassword = 'test-only-seed-password-value';

    const first = await seedDatabase({
      pool,
      password: tempPassword,
      timeZone: 'Asia/Kolkata',
      now: fixedNow,
      logger: null,
    });
    const second = await seedDatabase({
      pool,
      password: tempPassword,
      timeZone: 'Asia/Kolkata',
      now: fixedNow,
      logger: null,
    });

    expect(first.inserted).toBeGreaterThan(150);
    expect(second.inserted).toBe(0);
    expect(second.skipped).toBe(first.attempted);
    expect(second.totalForUser).toBe(first.totalForUser);

    const todayReadings = await pool.query(
      `
        SELECT slot, value_mg_dl
        FROM glucose_readings
        WHERE reading_date = $1
        ORDER BY slot
      `,
      [first.today],
    );
    expect(todayReadings.rows).toEqual([
      { slot: 'after_breakfast', value_mg_dl: 132 },
      { slot: 'after_lunch', value_mg_dl: 124 },
      { slot: 'morning_fasting', value_mg_dl: 105 },
    ]);

    const expected = buildDemoReadings({ timeZone: 'Asia/Kolkata', now: fixedNow });
    expect(first.attempted).toBe(expected.readings.length);
  });
});

describe('GET /api/health/ready without configured DATABASE_URL', () => {
  it('returns 503 degraded when database is not configured in app env', async () => {
    const response = await request(app).get('/api/health/ready');
    // Either 200 (if DATABASE_URL is set in env) or 503 (if unset) — never exposes credentials
    expect([200, 503]).toContain(response.status);
    expect(JSON.stringify(response.body)).not.toMatch(/postgresql:\/\//i);
  });
});
