import { describe, it, expect, beforeEach } from 'bun:test';
import request from 'supertest';
import { buildTestApp, createAdminAndLogin, registerAndLogin, type TestContext } from './helpers/testApp.js';
import { eventPayload } from './helpers/fixtures.js';

describe('Admin panel', () => {
  let ctx: TestContext;
  let admin: string;
  let host: string;
  let fan: string;
  let eventId: number;
  let ids: { admin: number; host: number; fan: number };

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const get = (path: string, token = admin) => request(ctx.app).get(`/api/admin${path}`).set(auth(token));
  const me = async (token: string) => (await request(ctx.app).get('/api/me').set(auth(token))).body.id as number;
  const seatsLeft = async () => (await request(ctx.app).get(`/api/events/${eventId}`).set(auth(admin))).body.seatsAvailable;

  beforeEach(async () => {
    ctx = await buildTestApp(new Date('2030-01-01T10:00:00.000Z'));
    admin = await createAdminAndLogin(ctx);
    host = await registerAndLogin(ctx.app, { name: 'Hana Host', email: 'hana@example.com', password: 'Password1!', role: 'owner' });
    fan = await registerAndLogin(ctx.app, { name: 'Fran Fan', email: 'fran@example.com', password: 'Password1!' });
    ids = { admin: await me(admin), host: await me(host), fan: await me(fan) };

    const { body: event } = await request(ctx.app)
      .post('/api/events')
      .set(auth(host))
      .send(eventPayload({ ticketPrice: 20, seatsAvailable: 10 }));
    eventId = event.id;
    await request(ctx.app).post(`/api/events/${eventId}/book`).set(auth(fan)).send({ tickets: 2 });
    const { body: cancelled } = await request(ctx.app).post(`/api/events/${eventId}/book`).set(auth(fan)).send({ tickets: 1 });
    await request(ctx.app).post(`/api/bookings/${cancelled.id}/cancel`).set(auth(fan));
  });

  it.each(['/overview', '/users', '/events', '/bookings'])('keeps %s for admins only', async (path) => {
    expect((await get(path, host)).status).toBe(403);
    expect((await get(path, fan)).status).toBe(403);
  });

  it('summarises the whole site', async () => {
    const res = await get('/overview');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      users: { total: 3, user: 1, owner: 1, admin: 1 },
      events: { total: 1, upcoming: 1, past: 0 },
      bookings: { confirmed: 1, cancelled: 1 },
      ticketsSold: 2,
      revenue: 40,
      walletBalances: 14960,
    });
  });

  it('lists every user with their balance and activity', async () => {
    const { body } = await get('/users');

    expect(body.map((u: { email: string }) => u.email)).toEqual(['admin@example.com', 'hana@example.com', 'fran@example.com']);
    expect(body[1]).toMatchObject({ id: ids.host, role: 'owner', eventsHosted: 1, bookings: 0 });
    expect(body[2]).toMatchObject({ id: ids.fan, name: 'Fran Fan', role: 'user', walletBalance: 4960, bookings: 1, eventsHosted: 0 });
    expect(body[2]).not.toHaveProperty('passwordHash');
  });

  it('lists every event with its host and sales', async () => {
    const { body } = await get('/events');
    expect(body).toEqual([expect.objectContaining({ id: eventId, ownerName: 'Hana Host', ticketsSold: 2, revenue: 40 })]);
  });

  it('lists every booking, newest first, with who and what', async () => {
    const { body } = await get('/bookings');

    expect(body).toHaveLength(2);
    expect(body[0]).toMatchObject({
      status: 'cancelled',
      tickets: 1,
      user: { id: ids.fan, name: 'Fran Fan', email: 'fran@example.com' },
      event: { id: eventId, name: 'Rock Night' },
    });
    expect(body[1]).toMatchObject({ status: 'confirmed', totalPrice: 40, ticketCode: expect.any(String) });
  });

  describe('changing roles', () => {
    const setRole = (id: number, role: unknown) =>
      request(ctx.app).patch(`/api/admin/users/${id}`).set(auth(admin)).send({ role });

    it('can turn a buyer into a host', async () => {
      const res = await setRole(ids.fan, 'owner');

      expect(res.status).toBe(200);
      expect(res.body.role).toBe('owner');
      const create = await request(ctx.app).post('/api/events').set(auth(fan)).send(eventPayload({ code: 'FAN-SHOW' }));
      expect(create.status).toBe(201);
    });

    it('rejects unknown roles', async () => {
      expect((await setRole(ids.fan, 'emperor')).status).toBe(400);
    });

    it("won't let admins change their own role", async () => {
      const res = await setRole(ids.admin, 'user');
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/your own/i);
    });

    it('returns 404 for an unknown user', async () => {
      expect((await setRole(999, 'owner')).status).toBe(404);
    });
  });

  describe('deleting users', () => {
    const remove = (id: number) => request(ctx.app).delete(`/api/admin/users/${id}`).set(auth(admin));

    it("removes the account and releases their upcoming seats", async () => {
      expect(await seatsLeft()).toBe(8);

      expect((await remove(ids.fan)).status).toBe(204);

      expect(await seatsLeft()).toBe(10);
      expect((await get('/users')).body).toHaveLength(2);
      expect((await request(ctx.app).get('/api/events').set(auth(fan))).status).toBe(401);
    });

    it("keeps a removed host's events, now without an owner", async () => {
      await remove(ids.host);
      const event = (await request(ctx.app).get(`/api/events/${eventId}`).set(auth(admin))).body;
      expect(event.ownerId).toBeNull();
    });

    it("won't let admins delete themselves", async () => {
      expect((await remove(ids.admin)).status).toBe(400);
    });

    it('returns 404 for an unknown user', async () => {
      expect((await remove(999)).status).toBe(404);
    });
  });
});
