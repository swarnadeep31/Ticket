import { describe, it, expect, beforeEach } from 'bun:test';
import request from 'supertest';
import { buildTestApp, TEST_GOOGLE_CLIENT_ID, type TestContext } from './helpers/testApp.js';

describe('Sign in with Google', () => {
  let ctx: TestContext;
  const google = (body: Record<string, unknown>) => request(ctx.app).post('/api/auth/google').send(body);

  beforeEach(async () => {
    ctx = await buildTestApp();
  });

  describe('GET /api/auth/providers', () => {
    it('publishes the Google client id so the frontend can show the button', async () => {
      const res = await request(ctx.app).get('/api/auth/providers');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ google: { clientId: TEST_GOOGLE_CLIENT_ID } });
    });

    it('reports Google as unavailable when it is not configured', async () => {
      const plain = await buildTestApp(undefined, { google: false });
      expect((await request(plain.app).get('/api/auth/providers')).body).toEqual({ google: null });
    });
  });

  describe('POST /api/auth/google', () => {
    it('creates an account on first sign-in and returns a session', async () => {
      const res = await google({ credential: 'google:g-123:Nia@Example.com' });

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({ name: 'Google g-123', email: 'nia@example.com', role: 'user' });
      expect(res.body.token).toEqual(expect.any(String));
      const me = await request(ctx.app).get('/api/me').set('Authorization', `Bearer ${res.body.token}`);
      expect(me.body.email).toBe('nia@example.com');
    });

    it('keeps the role and likes chosen on the sign-up page for new accounts', async () => {
      const res = await google({
        credential: 'google:g-9:host@example.com',
        role: 'owner',
        preferences: { likes: ['comedy'], dislikes: [] },
      });

      expect(res.body.user).toMatchObject({ role: 'owner', preferences: { likes: ['comedy'], dislikes: [] } });
    });

    it('signs an existing Google user back in without changing their role', async () => {
      const first = await google({ credential: 'google:g-123:nia@example.com' });

      const again = await google({ credential: 'google:g-123:nia@example.com', role: 'owner' });

      expect(again.status).toBe(200);
      expect(again.body.user.id).toBe(first.body.user.id);
      expect(again.body.user.role).toBe('user');
    });

    it('links Google to an existing password account with the same verified email', async () => {
      const { body: registered } = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Alice', email: 'alice@example.com', password: 'Password1!' });

      const res = await google({ credential: 'google:g-alice:alice@example.com' });

      expect(res.status).toBe(200);
      expect(res.body.user.id).toBe(registered.user.id);
      const password = await request(ctx.app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'Password1!' });
      expect(password.status).toBe(200);
    });

    it('refuses Google accounts whose email is not verified', async () => {
      const res = await google({ credential: 'google:g-1:x@example.com:unverified' });
      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/verified/i);
    });

    it('refuses a credential Google did not issue', async () => {
      const res = await google({ credential: 'forged' });
      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/google sign-in failed/i);
    });

    it('requires a credential', async () => {
      expect((await google({})).status).toBe(400);
    });

    it('answers 503 when Google sign-in is not configured', async () => {
      const plain = await buildTestApp(undefined, { google: false });
      const res = await request(plain.app).post('/api/auth/google').send({ credential: 'google:g:a@b.com' });
      expect(res.status).toBe(503);
    });

    it('does not let a Google-only account be opened with a password', async () => {
      await google({ credential: 'google:g-5:solo@example.com' });

      const res = await request(ctx.app).post('/api/auth/login').send({ email: 'solo@example.com', password: 'anything-at-all' });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid email or password');
    });
  });
});
