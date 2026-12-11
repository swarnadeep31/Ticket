import { describe, it, expect, afterEach } from 'bun:test';
import request from 'supertest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildTestApp } from './helpers/testApp.js';
import { openDatabase } from '../src/db/database.js';
import { loadConfig } from '../src/config.js';
import { fromCents, toCents } from '../src/money.js';

describe('HTTP plumbing', () => {
  it('reports health without authentication', async () => {
    const res = await request(buildTestApp().app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('answers unknown routes with a JSON 404', async () => {
    const res = await request(buildTestApp().app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });

  it('answers malformed JSON with 400', async () => {
    const res = await request(buildTestApp().app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/not valid JSON/i);
  });

  it('rejects a non-Bearer authorization header with 401', async () => {
    const res = await request(buildTestApp().app).get('/api/events').set('Authorization', 'Basic abc');
    expect(res.status).toBe(401);
  });
});

describe('database', () => {
  let dir: string | undefined;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it('persists data to a file and can be reopened without re-running migrations', () => {
    dir = mkdtempSync(join(tmpdir(), 'events-db-'));
    const file = join(dir, 'nested', 'events.db');

    const first = openDatabase(file);
    first.prepare("INSERT INTO users (name, email, password_hash) VALUES ('A', 'a@x.com', 'h')").run();
    first.close();

    const second = openDatabase(file);
    expect(second.prepare('SELECT COUNT(*) AS n FROM users').get()).toEqual({ n: 1 });
    second.close();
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
  it('applies sensible defaults for development', () => {
    expect(loadConfig({})).toMatchObject({
      port: 4000,
      databaseFile: './data/events.db',
      jwtExpiresIn: '1d',
    });
  });

  it('reads values from the environment', () => {
    const config = loadConfig({ PORT: '5000', JWT_SECRET: 's3cret', DATABASE_FILE: '/tmp/x.db' });
    expect(config).toMatchObject({ port: 5000, jwtSecret: 's3cret', databaseFile: '/tmp/x.db' });
  });

  it('refuses to start in production without a JWT secret', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);
  });
});
