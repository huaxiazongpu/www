import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '../../.env') });

function required(name, fallback) {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === '') throw new Error(`缺少环境变量 ${name}`);
  return v;
}

export const config = {
  port: Number(required('PORT', '3001')),
  mongoUri: required('MONGODB_URI', 'mongodb://127.0.0.1:27017/huaxiazongpu'),
  jwtSecret: required('JWT_SECRET', 'dev-only-secret-change-me-2026'),
  jwtExpiresIn: required('JWT_EXPIRES_IN', '7d'),
  nodeEnv: required('NODE_ENV', 'development'),
  clientOrigin: required('CLIENT_ORIGIN', 'http://localhost:5173'),
};
