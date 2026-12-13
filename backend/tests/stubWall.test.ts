import { describe, it, expect, beforeEach } from 'bun:test';
import request from 'supertest';
import { buildTestApp, createAdminAndLogin, registerAndLogin, type TestContext } from './helpers/testApp.js';
import { eventPayload } from './helpers/fixtures.js';

describe('GET /api/me/stubs (Stub Wall)', () => {
  let ctx: TestContext;
  let admin: string;
  let alice: string;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const createEvent = async (overrides: Record<string, unknown>) =>
    (await request(ctx.app).post('/api/events').set(auth(admin)).send(eventPayload(overrides))).body.id as number;
  const book = async (token: string, eventId: number, tickets: number) =>
    (await request(ctx.app).post(`/api/events/${eventId}/book`).set(auth(token)).send({ tickets })).body;
  const wall = async (token: string) => (await request(ctx.app).get('/api/me/stubs').set(auth(token))).body;

  beforeEach(async () => {
    ctx = await buildTestApp(new Date('2030-01-01T10:00:00.000Z'));
    admin = await createAdminAndLogin(ctx);
    alice = await registerAndLogin(ctx.app);
  });

  it('starts empty, with every badge still to earn', async () => {
    const res = await request(ctx.app).get('/api/me/stubs').set(auth(alice));

    expect(res.status).toBe(200);
    expect(res.body.stubs).toEqual([]);
    expect(res.body.stats).toEqual({
      eventsAttended: 0,
      ticketsTotal: 0,
      totalSpent: 0,
      venuesVisited: 0,
      categoriesExplored: 0,
      favouriteCategory: null,
      upcoming: 0,
    });
    expect(res.body.badges.every((b: { earned: boolean }) => !b.earned)).toBe(true);
  });

  it('turns past confirmed bookings into stubs with stats and badges', async () => {
    const gig = await createEvent({ code: 'GIG', name: 'Gig', venue: 'Arena', category: 'concert', startsAt: '2030-02-01T19:00:00.000Z', ticketPrice: 20 });
    const play = await createEvent({ code: 'PLAY', name: 'Play', venue: 'Playhouse', category: 'theatre', startsAt: '2030-02-10T19:00:00.000Z', ticketPrice: 10 });
    const skipped = await createEvent({ code: 'SKIP', name: 'Skipped', venue: 'Club', category: 'comedy', startsAt: '2030-02-05T19:00:00.000Z' });
    const derby = await createEvent({ code: 'DERBY', name: 'Derby', venue: 'Stadium', category: 'sports', startsAt: '2030-03-01T15:00:00.000Z' });

    await book(alice, gig, 2);
    await book(alice, play, 4);
    const cancelled = await book(alice, skipped, 1);
    await request(ctx.app).post(`/api/bookings/${cancelled.id}/cancel`).set(auth(alice));
    await book(alice, derby, 1);
    await book(admin, gig, 3);
    ctx.clock.now = new Date('2030-02-15T00:00:00.000Z');

    const { stubs, stats, badges } = await wall(alice);

    expect(stubs.map((s: { event: { name: string } }) => s.event.name)).toEqual(['Play', 'Gig']);
    expect(stubs[0]).toMatchObject({ tickets: 4, totalPrice: 40, ticketCode: expect.any(String), event: { venue: 'Playhouse', category: 'theatre' } });
    expect(stats).toEqual({
      eventsAttended: 2,
      ticketsTotal: 6,
      totalSpent: 80,
      venuesVisited: 2,
      categoriesExplored: 2,
      favouriteCategory: 'theatre', // tie broken by the most recent event
      upcoming: 1,
    });
    const earned = badges.filter((b: { earned: boolean }) => b.earned).map((b: { id: string }) => b.id);
    expect(earned).toEqual(expect.arrayContaining(['opening-night', 'bring-the-crew', 'early-bird']));
    expect(earned).not.toContain('genre-hopper');
  });

  it('requires authentication', async () => {
    expect((await request(ctx.app).get('/api/me/stubs')).status).toBe(401);
  });
});
