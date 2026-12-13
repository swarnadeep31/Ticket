import { describe, it, expect, beforeEach } from 'bun:test';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { buildTestApp, TEST_JWT_SECRET, type TestContext } from './helpers/testApp.js';

const validUser = { name: 'Alice', email: 'alice@example.com', password: 'Password1!' };

describe('POST /api/auth/register', () => {
  let ctx: TestContext;
  beforeEach(async () => {
    ctx = await buildTestApp();
  });

  it('creates a user and returns it without the password', async () => {
    const res = await request(ctx.app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Alice', email: 'alice@example.com', role: 'user' });
    expect(res.body.user.id).toEqual(expect.any(Number));
    expect(res.body.user).not.toHaveProperty('password');
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.token).toEqual(expect.any(String));
  });

  it('normalises the email to lower case', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'Alice@Example.COM' });

    expect(res.body.user.email).toBe('alice@example.com');
  });

  it('never registers an admin, even if a role is supplied', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({ ...validUser, role: 'admin' });

    expect(res.body.user.role).toBe('user');
  });

  it('rejects a duplicate email with 409', async () => {
    await request(ctx.app).post('/api/auth/register').send(validUser);
    const res = await request(ctx.app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already registered/i);
  });

  it.each([
    ['missing name', { email: 'a@b.com', password: 'Password1!' }],
    ['invalid email', { name: 'A', email: 'not-an-email', password: 'Password1!' }],
    ['short password', { name: 'A', email: 'a@b.com', password: 'short' }],
  ])('rejects %s with 400', async (_label, body) => {
    const res = await request(ctx.app).post('/api/auth/register').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
  });
});

describe('POST /api/auth/login', () => {
  let ctx: TestContext;
  beforeEach(async () => {
    ctx = await buildTestApp();
    await request(ctx.app).post('/api/auth/register').send(validUser);
  });

  it('returns a signed JWT carrying the user id and role', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });

    expect(res.status).toBe(200);
    const payload = jwt.verify(res.body.token, TEST_JWT_SECRET) as jwt.JwtPayload;
    expect(payload.sub).toBe(String(res.body.user.id));
    expect(payload.role).toBe('user');
  });

  it('is case-insensitive on email', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'ALICE@example.com', password: validUser.password });

    expect(res.status).toBe(200);
  });

  it('rejects a wrong password with 401 and a generic message', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'WrongPass1!' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it('rejects an unknown email with the same generic message', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Password1!' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it('rejects a malformed body with 400', async () => {
    const res = await request(ctx.app).post('/api/auth/login').send({ email: 'x' });

    expect(res.status).toBe(400);
  });
});
