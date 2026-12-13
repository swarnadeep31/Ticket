import { describe, it, expect, beforeEach } from 'bun:test';
import request from 'supertest';
import { buildTestApp, type TestContext } from './helpers/testApp.js';

describe('Onboarding (choosing interests after sign-up)', () => {
  let ctx: TestContext;
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeEach(async () => {
    ctx = await buildTestApp();
  });

  it('marks new password accounts as not yet onboarded', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({ name: 'Pat', email: 'pat@example.com', password: 'Password1!' });

    expect(res.body.user.onboarded).toBe(false);
  });

  it('marks new Google accounts as not yet onboarded', async () => {
    const res = await request(ctx.app).post('/api/auth/google').send({ credential: 'google:g-1:new@example.com' });
    expect(res.body.user.onboarded).toBe(false);
  });

  it('completes onboarding once interests are saved, even if none were picked', async () => {
    const { body } = await request(ctx.app)
      .post('/api/auth/register')
      .send({ name: 'Pat', email: 'pat@example.com', password: 'Password1!' });

    const res = await request(ctx.app).put('/api/me/preferences').set(auth(body.token)).send({ likes: [], dislikes: [] });

    expect(res.body.onboarded).toBe(true);
    const login = await request(ctx.app).post('/api/auth/login').send({ email: 'pat@example.com', password: 'Password1!' });
    expect(login.body.user.onboarded).toBe(true);
  });

  it('treats accounts created before onboarding existed as already onboarded', async () => {
    await ctx.db.collection('users').insertOne({
      _id: 500 as never,
      name: 'Old Timer',
      email: 'old@example.com',
      passwordHash: '',
      role: 'user',
      createdAt: '2029-01-01T00:00:00.000Z',
      walletBalanceCents: 0,
      likedCategories: [],
      dislikedCategories: [],
      googleId: 'g-old',
    });

    const res = await request(ctx.app).post('/api/auth/google').send({ credential: 'google:g-old:old@example.com' });

    expect(res.body.user.onboarded).toBe(true);
  });
});
