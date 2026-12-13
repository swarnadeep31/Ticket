import type { SignOptions } from 'jsonwebtoken';

export interface Config {
  port: number;
  /** MongoDB connection string, e.g. a MongoDB Atlas mongodb+srv:// URI. */
  mongoUri: string;
  databaseName: string;
  jwtSecret: string;
  jwtExpiresIn: SignOptions['expiresIn'];
  corsOrigin?: string;
}

const DEV_ONLY_SECRET = 'dev-only-insecure-secret';

/** Reads configuration from environment variables, failing fast on missing or unsafe settings. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI must be set (see backend/.env.example)');
  }
  if (env.NODE_ENV === 'production' && !env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in production');
  }
  return {
    port: Number(env.PORT ?? 4000),
    mongoUri: env.MONGODB_URI,
    databaseName: env.MONGODB_DB ?? 'stubs',
    jwtSecret: env.JWT_SECRET ?? DEV_ONLY_SECRET,
    jwtExpiresIn: (env.JWT_EXPIRES_IN ?? '1d') as SignOptions['expiresIn'],
    corsOrigin: env.CORS_ORIGIN,
  };
}
