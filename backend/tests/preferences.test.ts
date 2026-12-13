import { describe, it, expect, beforeEach } from 'bun:test';
import request from 'supertest';
import { buildTestApp, createAdminAndLogin, registerAndLogin, type TestContext } from './helpers/testApp.js';
import { eventPayload } from './helpers/fixtures.js';

describe('Preferences and "Picked for you"', () => {
  let ctx: TestContext;
  let admin: string;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const register = (body: Record<string, unknown>) =>
    request(ctx.app).post('/api/auth/register').send({ name: 'Pat', email: 'pat@example.com', password: 'Password1!', ...body });
  const codes = (events: { code: string }[]) => events.map((e) => e.code);

  beforeEach(async () => {
    ctx = await buildTestApp(new Date('2030-01-01T10:00:00.000Z'));
    admin = await createAdminAndLogin(ctx);
  });

  describe('at registration', () => {
    it('stores what the user likes and dislikes', async () => {
      const res = await register({ preferences: { likes: ['concert', 'comedy'], dislikes: ['sports'] } });

      expect(res.status).toBe(201);
      expect(res.body.user.preferences).toEqual({ likes: ['concert', 'comedy'], dislikes: ['sports'] });
    });

    it('defaults to no preferences', async () => {
      expect((await register({})).body.user.preferences).toEqual({ likes: [], dislikes: [] });
    });

    it('rejects unknown categories', async () => {
      expect((await register({ preferences: { likes: ['opera-on-ice'], dislikes: [] } })).status).toBe(400);
    });

    it('rejects a category that is both liked and disliked', async () => {
      const res = await register({ preferences: { likes: ['concert'], dislikes: ['concert'] } });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/both liked and disliked/i);
    });
  });

  describe('editing', () => {
    it('shows preferences on the profile and lets the user change them', async () => {
      const token = await registerAndLogin(ctx.app, {
        name: 'Pat',
        email: 'pat@example.com',
        password: 'Password1!',
        preferences: { likes: ['theatre'], dislikes: [] },
      });
      expect((await request(ctx.app).get('/api/me').set(auth(token))).body.preferences).toEqual({ likes: ['theatre'], dislikes: [] });

      const res = await request(ctx.app)
        .put('/api/me/preferences')
        .set(auth(token))
        .send({ likes: ['festival', 'festival'], dislikes: ['conference'] });

      expect(res.status).toBe(200);
      expect(res.body.preferences).toEqual({ likes: ['festival'], dislikes: ['conference'] });
      expect((await request(ctx.app).get('/api/me').set(auth(token))).body.preferences.likes).toEqual(['festival']);
    });

    it('validates edits', async () => {
      const token = await registerAndLogin(ctx.app);
      const res = await request(ctx.app).put('/api/me/preferences').set(auth(token)).send({ likes: 'concert' });
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events/for-you', () => {
    beforeEach(async () => {
      const seed = [
        { code: 'JAZZ', category: 'concert', startsAt: '2030-02-10T19:00:00.000Z' },
        { code: 'DERBY', category: 'sports', startsAt: '2030-02-05T15:00:00.000Z' },
        { code: 'LAUGH', category: 'comedy', startsAt: '2030-02-01T20:00:00.000Z' },
        { code: 'HAMLET', category: 'theatre', startsAt: '2030-03-01T19:00:00.000Z' },
        { code: 'GONE', category: 'concert', startsAt: '2030-01-02T19:00:00.000Z' },
      ];
      for (const event of seed) {
        await request(ctx.app).post('/api/events').set(auth(admin)).send(eventPayload(event));
      }
      ctx.clock.now = new Date('2030-01-03T00:00:00.000Z');
    });

    const forYou = async (preferences?: { likes: string[]; dislikes: string[] }) => {
      const token = await registerAndLogin(ctx.app, { name: 'Pat', email: 'pat@example.com', password: 'Password1!', preferences });
      const res = await request(ctx.app).get('/api/events/for-you').set(auth(token));
      expect(res.status).toBe(200);
      return codes(res.body);
    };

    it('picks upcoming events in liked categories, soonest first', async () => {
      expect(await forYou({ likes: ['concert', 'comedy'], dislikes: ['sports'] })).toEqual(['LAUGH', 'JAZZ']);
    });

    it('without likes, shows everything upcoming except dislikes', async () => {
      expect(await forYou({ likes: [], dislikes: ['sports'] })).toEqual(['LAUGH', 'JAZZ', 'HAMLET']);
    });

    it('without any preferences, shows everything upcoming', async () => {
      expect(await forYou()).toEqual(['LAUGH', 'DERBY', 'JAZZ', 'HAMLET']);
    });

    it('still lets everyone search every live event', async () => {
      const token = await registerAndLogin(ctx.app, {
        name: 'Pat',
        email: 'pat@example.com',
        password: 'Password1!',
        preferences: { likes: ['concert'], dislikes: ['sports'] },
      });
      const res = await request(ctx.app).get('/api/events/search').query({ category: 'sports' }).set(auth(token));
      expect(codes(res.body)).toEqual(['DERBY']);
    });
  });
});
