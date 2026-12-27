import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { env } from '../config/env.js';
import { runMigrations } from '../db/migrate.js';
import { closePool, createPool } from '../db/pool.js';
import { createAuthRateLimiter } from '../middleware/rateLimit.js';
import { JWT_ALGORITHM, JWT_AUDIENCE, JWT_ISSUER } from '../utils/jwt.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL || '';
const describeIfDb = testDatabaseUrl ? describe : describe.skip;

function assertIsolatedTestDatabase(connectionString) {
  const parsed = new URL(connectionString);
  const dbName = parsed.pathname.replace(/^\//, '');
  if (!dbName.endsWith('_test')) {
    throw new Error(`Refusing to run auth tests against non-test database "${dbName}".`);
  }
}

function extractCookieValue(setCookieHeaders, cookieName) {
  const header = (setCookieHeaders || []).find((entry) => entry.startsWith(`${cookieName}=`));
  if (!header) return null;
  const raw = header.split(';')[0];
  return raw.slice(cookieName.length + 1);
}

describeIfDb('Phase 2B Authentication & User Preferences (sweety_test)', () => {
  let pool;
  let app;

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

  it('registers a user, sets HttpOnly JWT + CSRF cookies, and omits password_hash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: '  Maya Test  ',
      email: '  Maya.Test@Example.com  ',
      password: 'StrongPassword#2026',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user).toMatchObject({
      name: 'Maya Test',
      email: 'maya.test@example.com',
      targets: {
        fastingMin: 80,
        fastingMax: 130,
        postmealMin: 80,
        postmealMax: 180,
      },
    });
    expect(res.body.user).not.toHaveProperty('password_hash');
    expect(res.body.user).not.toHaveProperty('password');

    const cookies = res.headers['set-cookie'] || [];
    const authCookieHeader = cookies.find((c) => c.startsWith(`${env.authCookieName}=`));
    const csrfCookieHeader = cookies.find((c) => c.startsWith(`${env.csrfCookieName}=`));
    expect(authCookieHeader).toContain('HttpOnly');
    expect(authCookieHeader).toContain('SameSite=Lax');
    expect(csrfCookieHeader).toBeDefined();
    expect(csrfCookieHeader).not.toContain('HttpOnly');
  });

  it('prevents duplicate emails including concurrent registration attempts', async () => {
    const payload = {
      name: 'Concurrent User',
      email: 'race@example.com',
      password: 'StrongPassword#2026',
    };

    const [first, second] = await Promise.all([
      request(app).post('/api/auth/register').send(payload),
      request(app).post('/api/auth/register').send(payload),
    ]);

    const statuses = [first.status, second.status].sort();
    expect(statuses).toEqual([201, 409]);
  });

  it('rejects invalid inputs and passwords exceeding bcrypt 72-byte limit', async () => {
    const invalidRes = await request(app).post('/api/auth/register').send({
      name: '   ',
      email: 'not-an-email',
      password: 'short',
    });
    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.error.fields).toHaveProperty('name');
    expect(invalidRes.body.error.fields).toHaveProperty('email');
    expect(invalidRes.body.error.fields).toHaveProperty('password');

    const multibyte73 = '🔒'.repeat(19); // 19 * 4 bytes = 76 UTF-8 bytes
    const overLimitRes = await request(app).post('/api/auth/register').send({
      name: 'Emoji User',
      email: 'emoji@example.com',
      password: multibyte73,
    });
    expect(overLimitRes.status).toBe(400);
    expect(overLimitRes.body.error.fields.password).toMatch(/72/);
  });

  it('logs in with valid credentials and returns generic message on invalid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Login User',
      email: 'login@example.com',
      password: 'ValidPassword#1',
    });

    const badPass = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'WrongPassword#2',
    });
    const unknownUser = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'WrongPassword#2',
    });

    expect(badPass.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(badPass.body.error.message).toBe(unknownUser.body.error.message);

    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'LOGIN@EXAMPLE.COM',
      password: 'ValidPassword#1',
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.user.email).toBe('login@example.com');
  });

  it('enforces authentication rate limiting on login attempts', async () => {
    const strictApp = createApp({
      dbPool: pool,
      authRateLimiter: createAuthRateLimiter({ max: 2, windowMs: 60_000 }),
    });

    await request(strictApp).post('/api/auth/login').send({ email: 'a@b.co', password: 'wrongpassword' });
    await request(strictApp).post('/api/auth/login').send({ email: 'a@b.co', password: 'wrongpassword' });
    const third = await request(strictApp)
      .post('/api/auth/login')
      .send({ email: 'a@b.co', password: 'wrongpassword' });

    expect(third.status).toBe(429);
    expect(third.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('protects /api/auth/me against missing, expired, and tampered JWTs', async () => {
    const missing = await request(app).get('/api/auth/me');
    expect(missing.status).toBe(401);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Token User',
      email: 'token@example.com',
      password: 'StrongPassword#2026',
    });
    const userId = reg.body.user.id;
    const validCookie = extractCookieValue(reg.headers['set-cookie'], env.authCookieName);

    const okRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`${env.authCookieName}=${validCookie}`]);
    expect(okRes.status).toBe(200);
    expect(okRes.body.user.id).toBe(userId);

    const expiredToken = jwt.sign({}, process.env.JWT_SECRET, {
      algorithm: JWT_ALGORITHM,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      subject: userId,
      expiresIn: -10,
    });
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`${env.authCookieName}=${expiredToken}`]);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.error.code).toBe('AUTH_TOKEN_EXPIRED');

    const tamperedRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`${env.authCookieName}=${validCookie.slice(0, -3)}abc`]);
    expect(tamperedRes.status).toBe(401);
    expect(tamperedRes.body.error.code).toBe('AUTH_TOKEN_INVALID');
  });

  it('enforces CSRF protection, validates targets, isolates two users, and clears cookies on logout', async () => {
    const regA = await request(app).post('/api/auth/register').send({
      name: 'User A',
      email: 'usera@example.com',
      password: 'StrongPassword#A1',
    });
    const regB = await request(app).post('/api/auth/register').send({
      name: 'User B',
      email: 'userb@example.com',
      password: 'StrongPassword#B1',
    });

    const authA = extractCookieValue(regA.headers['set-cookie'], env.authCookieName);
    const csrfA = extractCookieValue(regA.headers['set-cookie'], env.csrfCookieName);
    const authB = extractCookieValue(regB.headers['set-cookie'], env.authCookieName);

    // Missing CSRF header rejected
    const noCsrf = await request(app)
      .patch('/api/users/targets')
      .set('Cookie', [`${env.authCookieName}=${authA}`, `${env.csrfCookieName}=${csrfA}`])
      .send({
        targetFastingMin: 75,
        targetFastingMax: 125,
        targetPostmealMin: 80,
        targetPostmealMax: 170,
      });
    expect(noCsrf.status).toBe(403);
    expect(noCsrf.body.error.code).toBe('CSRF_INVALID');

    // Invalid target range (min >= max)
    const badRange = await request(app)
      .patch('/api/users/targets')
      .set('Cookie', [`${env.authCookieName}=${authA}`, `${env.csrfCookieName}=${csrfA}`])
      .set('X-CSRF-Token', csrfA)
      .send({
        targetFastingMin: 140,
        targetFastingMax: 120,
        targetPostmealMin: 80,
        targetPostmealMax: 180.5,
      });
    expect(badRange.status).toBe(400);
    expect(badRange.body.error.fields).toHaveProperty('targetFastingMax');
    expect(badRange.body.error.fields).toHaveProperty('targetPostmealMax');

    // User A attempts to include User B's id in payload — still updates ONLY User A!
    const validUpdate = await request(app)
      .patch('/api/users/targets')
      .set('Cookie', [`${env.authCookieName}=${authA}`, `${env.csrfCookieName}=${csrfA}`])
      .set('X-CSRF-Token', csrfA)
      .send({
        userId: regB.body.user.id,
        targetFastingMin: 75,
        targetFastingMax: 125,
        targetPostmealMin: 85,
        targetPostmealMax: 165,
      });
    expect(validUpdate.status).toBe(200);
    expect(validUpdate.body.user.id).toBe(regA.body.user.id);
    expect(validUpdate.body.user.targets).toEqual({
      fastingMin: 75,
      fastingMax: 125,
      postmealMin: 85,
      postmealMax: 165,
    });

    // User B targets remain untouched defaults
    const checkB = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`${env.authCookieName}=${authB}`]);
    expect(checkB.body.user.targets).toEqual({
      fastingMin: 80,
      fastingMax: 130,
      postmealMin: 80,
      postmealMax: 180,
    });

    // Logout requires CSRF and clears both cookies
    const badLogout = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', [`${env.authCookieName}=${authA}`, `${env.csrfCookieName}=${csrfA}`]);
    expect(badLogout.status).toBe(403);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', [`${env.authCookieName}=${authA}`, `${env.csrfCookieName}=${csrfA}`])
      .set('X-CSRF-Token', csrfA);
    expect(logoutRes.status).toBe(200);
    const cleared = (logoutRes.headers['set-cookie'] || []).join(' ');
    expect(cleared).toContain(`${env.authCookieName}=;`);
    expect(cleared).toContain(`${env.csrfCookieName}=;`);
  });
});
