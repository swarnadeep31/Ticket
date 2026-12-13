import { describe, it, expect, beforeEach } from 'bun:test';
import request from 'supertest';
import { buildTestApp, createAdminAndLogin, registerAndLogin, type TestContext } from './helpers/testApp.js';
import { eventPayload } from './helpers/fixtures.js';

const EVENT_START = new Date('2030-03-01T19:00:00.000Z');

describe('Hosts (event owners)', () => {
  let ctx: TestContext;
  let admin: string;
  let hostA: string;
  let hostB: string;
  let fan: string;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const userId = async (token: string) => (await request(ctx.app).get('/api/me').set(auth(token))).body.id as number;
  const createEvent = (token: string, overrides: Record<string, unknown> = {}) =>
    request(ctx.app).post('/api/events').set(auth(token)).send(eventPayload({ startsAt: EVENT_START.toISOString(), ...overrides }));

  beforeEach(async () => {
    ctx = await buildTestApp(new Date('2030-01-01T10:00:00.000Z'));
    admin = await createAdminAndLogin(ctx);
    hostA = await registerAndLogin(ctx.app, { name: 'Hana Host', email: 'hana@example.com', password: 'Password1!', role: 'owner' });
    hostB = await registerAndLogin(ctx.app, { name: 'Omar Owner', email: 'omar@example.com', password: 'Password1!', role: 'owner' });
    fan = await registerAndLogin(ctx.app, { name: 'Fran Fan', email: 'fran@example.com', password: 'Password1!' });
  });

  it('lets people sign up as hosts', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({ name: 'Nia', email: 'nia@example.com', password: 'Password1!', role: 'owner' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('owner');
  });

  it('records the host as the owner of events they create', async () => {
    const res = await createEvent(hostA);

    expect(res.status).toBe(201);
    expect(res.body.ownerId).toBe(await userId(hostA));
  });

  it('lets a host manage their own events', async () => {
    const { body: event } = await createEvent(hostA);

    expect((await request(ctx.app).put(`/api/events/${event.id}`).set(auth(hostA)).send({ name: 'Renamed' })).status).toBe(200);
    expect((await request(ctx.app).post(`/api/events/${event.id}/add-seats`).set(auth(hostA)).send({ seats: 5 })).status).toBe(200);
    expect((await request(ctx.app).delete(`/api/events/${event.id}`).set(auth(hostA))).status).toBe(204);
  });

  it("stops a host from managing someone else's event", async () => {
    const { body: event } = await createEvent(hostA);

    const put = await request(ctx.app).put(`/api/events/${event.id}`).set(auth(hostB)).send({ name: 'Mine now' });
    const seats = await request(ctx.app).post(`/api/events/${event.id}/add-seats`).set(auth(hostB)).send({ seats: 5 });
    const del = await request(ctx.app).delete(`/api/events/${event.id}`).set(auth(hostB));

    expect([put.status, seats.status, del.status]).toEqual([403, 403, 403]);
    expect(put.body.error).toMatch(/events you host/i);
  });

  it('lets the admin manage any event', async () => {
    const { body: event } = await createEvent(hostA);

    expect((await request(ctx.app).put(`/api/events/${event.id}`).set(auth(admin)).send({ name: 'Moderated' })).status).toBe(200);
    expect((await request(ctx.app).delete(`/api/events/${event.id}`).set(auth(admin))).status).toBe(204);
  });

  it('still keeps ticket buyers from creating events', async () => {
    expect((await createEvent(fan)).status).toBe(403);
  });

  describe('GET /api/host/events', () => {
    it("lists the host's own events, past ones included, with sales figures", async () => {
      const { body: mine } = await createEvent(hostA, { code: 'MINE', ticketPrice: 20 });
      await createEvent(hostA, { code: 'MINE-PAST', startsAt: '2030-01-05T19:00:00.000Z' });
      await createEvent(hostB, { code: 'THEIRS' });
      await request(ctx.app).post(`/api/events/${mine.id}/book`).set(auth(fan)).send({ tickets: 3 });
      ctx.clock.now = new Date('2030-01-10T00:00:00.000Z');

      const res = await request(ctx.app).get('/api/host/events').set(auth(hostA));

      expect(res.status).toBe(200);
      expect(res.body.map((e: { code: string }) => e.code)).toEqual(['MINE-PAST', 'MINE']);
      expect(res.body[1]).toMatchObject({ ticketsSold: 3, revenue: 60, ticketsCheckedIn: 0 });
    });

    it('is not available to ticket buyers', async () => {
      expect((await request(ctx.app).get('/api/host/events').set(auth(fan))).status).toBe(403);
    });
  });

  describe('door check-in', () => {
    it("lets a host admit tickets for their events only", async () => {
      const { body: mine } = await createEvent(hostA, { code: 'MINE' });
      const { body: theirs } = await createEvent(hostB, { code: 'THEIRS' });
      const { body: myTicket } = await request(ctx.app).post(`/api/events/${mine.id}/book`).set(auth(fan)).send({ tickets: 1 });
      const { body: theirTicket } = await request(ctx.app).post(`/api/events/${theirs.id}/book`).set(auth(fan)).send({ tickets: 1 });
      ctx.clock.now = new Date(EVENT_START.getTime() - 3_600_000);

      const ok = await request(ctx.app).post('/api/check-in').set(auth(hostA)).send({ code: myTicket.ticketCode });
      const refused = await request(ctx.app).post('/api/check-in').set(auth(hostA)).send({ code: theirTicket.ticketCode });

      expect(ok.status).toBe(200);
      expect(refused.status).toBe(403);
      expect((await request(ctx.app).get(`/api/events/${theirs.id}/attendance`).set(auth(hostA))).status).toBe(403);
      expect((await request(ctx.app).get(`/api/events/${mine.id}/attendance`).set(auth(hostA))).status).toBe(200);
    });
  });
});
