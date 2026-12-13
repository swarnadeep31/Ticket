import { describe, it, expect } from 'bun:test';
import request from 'supertest';
import { buildTestApp, freshDatabase } from './helpers/testApp.js';
import { inTransaction, openDatabase } from '../src/db/database.js';
import { UserRepository } from '../src/repositories/userRepository.js';
import { loadConfig } from '../src/config.js';
import { fromCents, toCents } from '../src/money.js';

describe('HTTP plumbing', () => {
  it('reports health without authentication', async () => {
    const res = await request((await buildTestApp()).app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('answers unknown routes with a JSON 404', async () => {
    const res = await request((await buildTestApp()).app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });

  it('answers malformed JSON with 400', async () => {
    const res = await request((await buildTestApp()).app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/not valid JSON/i);
  });

  it('rejects a non-Bearer authorization header with 401', async () => {
    const res = await request((await buildTestApp()).app).get('/api/events').set('Authorization', 'Basic abc');
    expect(res.status).toBe(401);
  });
});

describe('database', () => {
  const newUser = (email: string) => ({ name: 'A', email, passwordHash: 'h', role: 'user' as const });

  it('hands out small sequential ids', async () => {
    const users = new UserRepository(await freshDatabase());
    const ids = [(await users.create(newUser('a@x.com'))).id, (await users.create(newUser('b@x.com'))).id];
    expect(ids).toEqual([1, 2]);
  });

  it('rolls back every write in a transaction that fails', async () => {
    const db = await freshDatabase();
    const users = new UserRepository(db);

    const attempt = inTransaction(db, async () => {
      await users.create(newUser('a@x.com'));
      throw new Error('boom');
    });

    await expect(attempt).rejects.toThrow('boom');
    expect(await db.collection('users').countDocuments()).toBe(0);
  });

  it('lets nested transactions join the outer one', async () => {
    const db = await freshDatabase();
    const users = new UserRepository(db);

    const attempt = inTransaction(db, async () => {
      await inTransaction(db, () => users.create(newUser('inner@x.com')));
      throw new Error('outer fails');
    });

    await expect(attempt).rejects.toThrow('outer fails');
    expect(await users.findByEmail('inner@x.com')).toBeUndefined();
  });

  it('enforces unique emails at the database level', async () => {
    const users = new UserRepository(await freshDatabase());
    await users.create(newUser('dup@x.com'));
    await expect(users.create(newUser('dup@x.com'))).rejects.toThrow(/duplicate key/i);
  });

  it('keeps data when the database is opened again', async () => {
    const first = await freshDatabase();
    await new UserRepository(first).create(newUser('a@x.com'));

    const again = await openDatabase(first.client, first.db.databaseName);

    expect(await new UserRepository(again).findByEmail('a@x.com')).toBeDefined();
  });
});

describe('money', () => {
  it('converts between decimal amounts and integer cents without drift', () => {
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents(49.99)).toBe(4999);
    expect(fromCents(4999)).toBe(49.99);
  });
});

describe('loadConfig', () => {
  const MONGODB_URI = 'mongodb://localhost:27017';

  it('applies sensible defaults for development', () => {
    expect(loadConfig({ MONGODB_URI })).toMatchObject({
      port: 4000,
      mongoUri: MONGODB_URI,
      databaseName: 'stubs',
      jwtExpiresIn: '1d',
    });
  });

  it('reads values from the environment', () => {
    const config = loadConfig({ MONGODB_URI, PORT: '5000', JWT_SECRET: 's3cret', MONGODB_DB: 'stubs_prod' });
    expect(config).toMatchObject({ port: 5000, jwtSecret: 's3cret', databaseName: 'stubs_prod' });
  });

  it('refuses to start without a MongoDB connection string', () => {
    expect(() => loadConfig({})).toThrow(/MONGODB_URI/);
  });

  it('refuses to start in production without a JWT secret', () => {
    expect(() => loadConfig({ MONGODB_URI, NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);
  });
});
