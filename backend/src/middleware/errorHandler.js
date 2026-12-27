import { isProduction } from '../config/env.js';

export function errorHandler(err, _req, res, _next) {
  const statusCode = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
  const code = err?.code || (statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR');
  const message =
    statusCode >= 500 && isProduction
      ? 'An unexpected error occurred.'
      : err?.message || 'An unexpected error occurred.';

  if (!isProduction && statusCode >= 500) {
    // eslint-disable-next-line no-console
    console.error('[Sweety API Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    error: { code, message },
  });
}
