import { describe, it, expect, beforeEach } from 'bun:test';
import request from 'supertest';
import { buildTestApp, createAdminAndLogin, registerAndLogin, type TestContext } from './helpers/testApp.js';
import { eventPayload } from './helpers/fixtures.js';

describe('Events API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const createEvent = (overrides = {}) =>
    request(ctx.app).post('/api/events').set(auth(adminToken)).send(eventPayload(overrides));

  beforeEach(async () => {
    ctx = await buildTestApp();
    adminToken = await createAdminAndLogin(ctx);
    userToken = await registerAndLogin(ctx.app);
  });

  describe('authentication', () => {
    it('rejects requests without a token with 401', async () => {
      const res = await request(ctx.app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('rejects a tampered token with 401', async () => {
      const res = await request(ctx.app).get('/api/events').set(auth(`${userToken}x`));
      expect(res.status).toBe(401);
    });

    it('rejects a token for a user that no longer exists with 401', async () => {
      await ctx.db.collection('users').deleteMany({});
      const res = await request(ctx.app).get('/api/events').set(auth(userToken));
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/events', () => {
    it('lets an admin create an event', async () => {
      const res = await createEvent();

      expect(res.status).toBe(201);
      expect(res.body).toEqual({ id: expect.any(Number), ownerId: expect.any(Number), ...eventPayload() });
    });

    it('forbids regular users with 403', async () => {
      const res = await request(ctx.app).post('/api/events').set(auth(userToken)).send(eventPayload());
      expect(res.status).toBe(403);
    });

    it('rejects a duplicate event code with 409', async () => {
      await createEvent();
      const res = await createEvent({ name: 'Another show' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code .*already exists/i);
    });

    it('treats event codes case-insensitively', async () => {
      await createEvent({ code: 'abc-1' });
      const res = await createEvent({ code: 'ABC-1' });
      expect(res.status).toBe(409);
    });

    it('rejects events dated in the past', async () => {
      const res = await createEvent({ startsAt: '2029-12-31T10:00:00.000Z' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/future/i);
    });

    it.each([
      ['unknown category', { category: 'circus-of-doom' }],
      ['negative price', { ticketPrice: -1 }],
      ['price with more than two decimals', { ticketPrice: 1.234 }],
      ['fractional seats', { seatsAvailable: 1.5 }],
      ['negative seats', { seatsAvailable: -3 }],
      ['empty name', { name: '' }],
      ['invalid date', { startsAt: 'tomorrow-ish' }],
    ])('rejects %s with 400', async (_label, overrides) => {
      const res = await createEvent(overrides);
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events, soonest first', async () => {
      await createEvent({ code: 'LATER', startsAt: '2030-06-01T10:00:00.000Z' });
      await createEvent({ code: 'SOON', startsAt: '2030-02-01T10:00:00.000Z' });
      await createEvent({ code: 'PAST-SOON', startsAt: '2030-01-05T10:00:00.000Z' });
      ctx.clock.now = new Date('2030-01-10T00:00:00.000Z');

      const res = await request(ctx.app).get('/api/events').set(auth(userToken));

      expect(res.status).toBe(200);
      expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('lets an admin update event details', async () => {
      const { body: created } = await createEvent();

      const res = await request(ctx.app)
        .put(`/api/events/${created.id}`)
        .set(auth(adminToken))
        .send({ name: 'Rock Night Deluxe', ticketPrice: 59.5 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: created.id, name: 'Rock Night Deluxe', ticketPrice: 59.5, code: 'ROCK-2030' });
    });

    it('allows keeping the same code', async () => {
      const { body: created } = await createEvent();
      const res = await request(ctx.app)
        .put(`/api/events/${created.id}`)
        .set(auth(adminToken))
        .send({ code: 'ROCK-2030' });
      expect(res.status).toBe(200);
    });

    it('rejects changing the code to one used by another event', async () => {
      await createEvent({ code: 'TAKEN' });
      const { body: created } = await createEvent({ code: 'MINE' });

      const res = await request(ctx.app)
        .put(`/api/events/${created.id}`)
        .set(auth(adminToken))
        .send({ code: 'taken' });

      expect(res.status).toBe(409);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).put('/api/events/999').set(auth(adminToken)).send({ name: 'X' });
      expect(res.status).toBe(404);
    });

    it('rejects an empty update with 400', async () => {
      const { body: created } = await createEvent();
      const res = await request(ctx.app).put(`/api/events/${created.id}`).set(auth(adminToken)).send({});
      expect(res.status).toBe(400);
    });

    it('does not allow seats to be changed directly', async () => {
      const { body: created } = await createEvent();
      const res = await request(ctx.app)
        .put(`/api/events/${created.id}`)
        .set(auth(adminToken))
        .send({ seatsAvailable: 5000 });
      expect(res.status).toBe(400);
    });

    it('forbids regular users with 403', async () => {
      const { body: created } = await createEvent();
      const res = await request(ctx.app).put(`/api/events/${created.id}`).set(auth(userToken)).send({ name: 'X' });
      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('lets an admin delete an event', async () => {
      const { body: created } = await createEvent();

      const res = await request(ctx.app).delete(`/api/events/${created.id}`).set(auth(adminToken));
      expect(res.status).toBe(204);

      const list = await request(ctx.app).get('/api/events').set(auth(adminToken));
      expect(list.body).toEqual([]);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).delete('/api/events/999').set(auth(adminToken));
      expect(res.status).toBe(404);
    });

    it('returns 400 for a non-numeric id', async () => {
      const res = await request(ctx.app).delete('/api/events/abc').set(auth(adminToken));
      expect(res.status).toBe(400);
    });

    it('forbids regular users with 403', async () => {
      const { body: created } = await createEvent();
      const res = await request(ctx.app).delete(`/api/events/${created.id}`).set(auth(userToken));
      expect(res.status).toBe(403);
    });
  });
});
