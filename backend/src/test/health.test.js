import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app, { createApp } from '../app.js';

describe('GET /api/health', () => {
  it('returns 200 with service health payload', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      status: 'ok',
    });
    expect(response.body.service).toBeTruthy();
    expect(response.body.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(typeof response.body.uptimeSeconds).toBe('number');
  });

  it('returns 404 JSON for unknown routes', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: 'NOT_FOUND',
      },
    });
  });

  it('serves SPA fallback for React Router routes while keeping JSON 404 on /api/*', async () => {
    const tempDist = fs.mkdtempSync(path.join(os.tmpdir(), 'sweety-dist-'));
    try {
      fs.writeFileSync(
        path.join(tempDist, 'index.html'),
        '<!doctype html><html><body><div id="root">Sweety SPA</div></body></html>',
      );
      const spaApp = createApp({ frontendDistDir: tempDist, serveStatic: true });

      const spaRes = await request(spaApp).get('/dashboard');
      expect(spaRes.status).toBe(200);
      expect(spaRes.headers['content-type']).toMatch(/text\/html/);
      expect(spaRes.headers['cache-control']).toBe('no-cache');
      expect(spaRes.text).toContain('Sweety SPA');

      const api404 = await request(spaApp).get('/api/unknown-endpoint');
      expect(api404.status).toBe(404);
      expect(api404.body).toMatchObject({
        success: false,
        error: { code: 'NOT_FOUND' },
      });
    } finally {
      fs.rmSync(tempDist, { recursive: true, force: true });
    }
  });
});
