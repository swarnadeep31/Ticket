import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../../src/app.js';
import { openDatabase, type Database } from '../../src/db/database.js';
import { UserRepository } from '../../src/repositories/userRepository.js';
import { hashPassword } from '../../src/services/passwordHasher.js';

export const TEST_JWT_SECRET = 'test-secret';

export interface TestContext {
  app: Express;
  db: Database;
  /** Mutable clock so tests can travel in time. */
  clock: { now: Date };
}

/**
 * Builds a fresh app backed by a throw-away SQLite database.
 * A real (file-format) SQLite engine is used; ':memory:' only avoids disk I/O in tests.
 */
export function buildTestApp(now = new Date('2030-01-01T10:00:00.000Z')): TestContext {
  const db = openDatabase(':memory:');
  const clock = { now };
  const app = createApp({ db, jwtSecret: TEST_JWT_SECRET, now: () => clock.now });
  return { app, db, clock };
}

/** Demo credit given to helper-created accounts so booking specs can pay. */
export const STARTING_CREDIT = 5000;

const topUp = async (app: Express, token: string, amount: number) => {
  if (amount > 0) await request(app).post('/api/wallet/top-up').set('Authorization', `Bearer ${token}`).send({ amount });
};

export async function registerAndLogin(
  app: Express,
  user: Record<string, unknown> = { name: 'Alice', email: 'alice@example.com', password: 'Password1!' },
  { credit = STARTING_CREDIT }: { credit?: number } = {},
): Promise<string> {
  await request(app).post('/api/auth/register').send(user);
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: user.email, password: user.password });
  const token = res.body.token as string;
  await topUp(app, token, credit);
  return token;
}

export async function createAdminAndLogin(ctx: TestContext): Promise<string> {
  const users = new UserRepository(ctx.db);
  users.create({
    name: 'Admin',
    email: 'admin@example.com',
    passwordHash: await hashPassword('AdminPass1!'),
    role: 'admin',
  });
  const res = await request(ctx.app)
    .post('/api/auth/login')
    .send({ email: 'admin@example.com', password: 'AdminPass1!' });
  const token = res.body.token as string;
  await topUp(ctx.app, token, STARTING_CREDIT);
  return token;
}
