import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../../src/app.js';
import { randomUUID } from 'node:crypto';
import type { MongoClient } from 'mongodb';
import { openDatabase, type Database } from '../../src/db/database.js';
import { UserRepository } from '../../src/repositories/userRepository.js';
import { hashPassword } from '../../src/services/passwordHasher.js';
import type { GoogleTokenVerifier } from '../../src/services/googleVerifier.js';

export const TEST_JWT_SECRET = 'test-secret';

export interface TestContext {
  app: Express;
  db: Database;
  /** Mutable clock so tests can travel in time. */
  clock: { now: Date };
}

/** The connection to the in-memory replica set started by tests/setup/mongo.ts. */
const testClient = () => {
  const client = (globalThis as { __testMongoClient?: MongoClient }).__testMongoClient;
  if (!client) throw new Error('Test MongoDB is not running; is tests/setup/mongo.ts preloaded?');
  return client;
};

/** A brand-new, empty database on the test MongoDB, with the app's indexes. */
export const freshDatabase = (): Promise<Database> => openDatabase(testClient(), `test_${randomUUID().slice(0, 12)}`);

/**
 * Builds a fresh app backed by its own throw-away MongoDB database, so tests
 * never see each other's data.
 */
/**
 * Stand-in for Google's token check: a credential "google:<sub>:<email>[:unverified]"
 * verifies to that identity; anything else is rejected, like a forged token.
 */
export const fakeGoogleVerifier: GoogleTokenVerifier = {
  async verify(credential) {
    const [scheme, sub, email, flag] = credential.split(':');
    if (scheme !== 'google' || !sub || !email) throw new Error('invalid token');
    return { sub, email, emailVerified: flag !== 'unverified', name: `Google ${sub}` };
  },
};

export const TEST_GOOGLE_CLIENT_ID = 'test-client.apps.googleusercontent.com';

export async function buildTestApp(
  now = new Date('2030-01-01T10:00:00.000Z'),
  { google = true }: { google?: boolean } = {},
): Promise<TestContext> {
  const db = await freshDatabase();
  const clock = { now };
  const app = createApp({
    db,
    jwtSecret: TEST_JWT_SECRET,
    now: () => clock.now,
    ...(google && { google: { clientId: TEST_GOOGLE_CLIENT_ID, verifier: fakeGoogleVerifier } }),
  });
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
  await users.create({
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
