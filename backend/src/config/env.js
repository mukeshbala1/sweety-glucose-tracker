import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (value) => {
  if (!value) {
    return ['http://localhost:5173'];
  }
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number.parseInt(process.env.PORT || '5000', 10),
  appName: process.env.APP_NAME || 'Sweety API',
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
});

export const isProduction = env.nodeEnv === 'production';
