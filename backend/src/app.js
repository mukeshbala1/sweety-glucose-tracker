import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { createApiRouter } from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp({ dbPool, authRateLimiter } = {}) {
  const app = express();

  if (dbPool) {
    app.locals.dbPool = dbPool;
  }

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        // Allow server-to-server requests (curl, health probes, Vite proxy) without an Origin header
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

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;
