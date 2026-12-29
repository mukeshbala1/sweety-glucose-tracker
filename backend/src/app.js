import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { createApiRouter } from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_FRONTEND_DIST = path.resolve(__dirname, '../../frontend/dist');

export function createApp({
  dbPool,
  authRateLimiter,
  frontendDistDir = DEFAULT_FRONTEND_DIST,
  serveStatic,
} = {}) {
  const app = express();

  if (dbPool) {
    app.locals.dbPool = dbPool;
  }

  // Trust Render / reverse-proxy headers for accurate client IPs (rate limiting) and HTTPS detection
  app.set('trust proxy', 1);

  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          fontSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: env.nodeEnv === 'production' ? [] : null,
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin / server-to-server requests (health probes, curl, Vite proxy)
        if (!origin || env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        const corsError = new Error(`CORS blocked for origin: ${origin}`);
        corsError.statusCode = 403;
        corsError.code = 'CORS_ORIGIN_DENIED';
        return callback(corsError);
      },
      credentials: true,
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    }),
  );

  if (env.nodeEnv !== 'test') {
    app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
  }

  app.use(cookieParser());
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));

  app.use('/api', createApiRouter({ authRateLimiter }));
  // Preserve JSON 404 responses for all unknown /api routes even when SPA fallback is enabled
  app.use('/api', notFound);

  const indexHtmlPath = path.join(frontendDistDir, 'index.html');
  const shouldServeStatic =
    serveStatic === true ||
    (serveStatic !== false && env.nodeEnv === 'production' && fs.existsSync(indexHtmlPath));

  if (shouldServeStatic && fs.existsSync(indexHtmlPath)) {
    const assetsDir = path.join(frontendDistDir, 'assets');
    if (fs.existsSync(assetsDir)) {
      app.use('/assets', express.static(assetsDir, { maxAge: '1y', immutable: true }));
    }

    const imagesDir = path.join(frontendDistDir, 'images');
    if (fs.existsSync(imagesDir)) {
      app.use('/images', express.static(imagesDir, { maxAge: '7d' }));
    }

    app.use(express.static(frontendDistDir, { maxAge: '1h', index: false }));

    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(indexHtmlPath);
    });
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;
