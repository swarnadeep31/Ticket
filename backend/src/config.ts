import type { SignOptions } from 'jsonwebtoken';

export interface Config {
  port: number;
  databaseFile: string;
  jwtSecret: string;
  jwtExpiresIn: SignOptions['expiresIn'];
  corsOrigin?: string;
}

const DEV_ONLY_SECRET = 'dev-only-insecure-secret';

/** Reads configuration from environment variables, failing fast on unsafe production setups. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const isProduction = env.NODE_ENV === 'production';
  if (isProduction && !env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in production');
  }
  return {
    port: Number(env.PORT ?? 4000),
    databaseFile: env.DATABASE_FILE ?? './data/events.db',
    jwtSecret: env.JWT_SECRET ?? DEV_ONLY_SECRET,
    jwtExpiresIn: (env.JWT_EXPIRES_IN ?? '1d') as SignOptions['expiresIn'],
    corsOrigin: env.CORS_ORIGIN,
  };
}
