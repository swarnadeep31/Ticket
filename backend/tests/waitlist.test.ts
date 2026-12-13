import { describe, it, expect, beforeEach } from 'bun:test';
import request from 'supertest';
import { buildTestApp, createAdminAndLogin, registerAndLogin, type TestContext } from './helpers/testApp.js';
import { eventPayload } from './helpers/fixtures.js';

/**
 * Seat Relay: a fair waitlist. When seats are freed on a busy event they are
 * held for the earliest waitlister whose party fits, for a limited time,
 * before anyone else can book them.
 */
describe('Seat Relay waitlist', () => {
  let ctx: TestContext;
  let admin: string;
  let alice: string;
  let bob: string;
  let carol: string;
  let eventId: number;

  const START = new Date('2030-01-01T10:00:00.000Z');
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const minutesLater = (minutes: number) => new Date(START.getTime() + minutes * 60_000);

  const book = (token: string, tickets: number) =>
    request(ctx.app).post(`/api/events/${eventId}/book`).set(auth(token)).send({ tickets });
  const join = (token: string, tickets: unknown, id = eventId) =>
    request(ctx.app).post(`/api/events/${id}/waitlist`).set(auth(token)).send({ tickets });
  const leave = (token: string) => request(ctx.app).delete(`/api/events/${eventId}/waitlist`).set(auth(token));
  const mine = async (token: string) => (await request(ctx.app).get('/api/waitlist/me').set(auth(token))).body;
  const claim = (token: string, entryId: number) =>
    request(ctx.app).post(`/api/waitlist/${entryId}/claim`).set(auth(token));
  const seatsLeft = async () =>
    (await request(ctx.app).get(`/api/events/${eventId}`).set(auth(admin))).body.seatsAvailable;
  const cancel = (token: string, bookingId: number) =>
    request(ctx.app).post(`/api/bookings/${bookingId}/cancel`).set(auth(token));

  beforeEach(async () => {
    ctx = await buildTestApp(START);
    admin = await createAdminAndLogin(ctx);
    alice = await registerAndLogin(ctx.app, { name: 'Alice', email: 'alice@example.com', password: 'Password1!' });
    bob = await registerAndLogin(ctx.app, { name: 'Bob', email: 'bob@example.com', password: 'Password1!' });
    carol = await registerAndLogin(ctx.app, { name: 'Carol', email: 'carol@example.com', password: 'Password1!' });
    const res = await request(ctx.app)
      .post('/api/events')
      .set(auth(admin))
      .send(eventPayload({ seatsAvailable: 4, ticketPrice: 20 }));
    eventId = res.body.id;
  });

  describe('joining', () => {
    it('refuses to waitlist when enough seats are available to book directly', async () => {
      const res = await join(bob, 2);
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/book them directly/i);
    });

    it('adds the user to the line when the event is sold out', async () => {
      await book(alice, 4);

      const res = await join(bob, 2);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ eventId, tickets: 2, status: 'waiting', position: 1, joinedAt: START.toISOString() });
    });

    it('allows joining when the party is larger than the seats left', async () => {
      await book(alice, 3);
      expect((await join(bob, 2)).status).toBe(201);
    });

    it('numbers people in the order they joined', async () => {
      await book(alice, 4);
      await join(bob, 1);
      const res = await join(carol, 1);
      expect(res.body.position).toBe(2);
    });

    it('lists the caller’s active entries with the event summary', async () => {
      await book(alice, 4);
      await join(bob, 2);

      const entries = await mine(bob);

      expect(entries).toHaveLength(1);
      expect(entries[0]).toMatchObject({ status: 'waiting', position: 1, event: { id: eventId, name: 'Rock Night' } });
      expect(await mine(carol)).toEqual([]);
    });

    it('rejects joining the same line twice with 409', async () => {
      await book(alice, 4);
      await join(bob, 2);
      const res = await join(bob, 1);
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already on the waitlist/i);
    });

    it('rejects joining once the event has started', async () => {
      await book(alice, 4);
      ctx.clock.now = new Date('2030-03-01T19:00:00.000Z');
      expect((await join(bob, 1)).status).toBe(400);
    });

    it.each([0, 1.5, '2', undefined])('rejects an invalid party size (%s) with 400', async (tickets) => {
      await book(alice, 4);
      expect((await join(bob, tickets)).status).toBe(400);
    });

    it('returns 404 for an unknown event', async () => {
      expect((await join(bob, 1, 999)).status).toBe(404);
    });
  });

  describe('leaving', () => {
    it('removes the entry and moves everyone behind up', async () => {
      await book(alice, 4);
      await join(bob, 1);
      await join(carol, 1);

      expect((await leave(bob)).status).toBe(204);

      expect(await mine(bob)).toEqual([]);
      expect((await mine(carol))[0].position).toBe(1);
    });

    it('returns 404 when the user is not on the waitlist', async () => {
      expect((await leave(bob)).status).toBe(404);
    });
  });

  describe('releasing seats', () => {
    it('holds freed seats for the first person in line', async () => {
      const { body: booking } = await book(alice, 4);
      await join(bob, 2);

      await cancel(alice, booking.id);

      const [entry] = await mine(bob);
      expect(entry).toMatchObject({ status: 'offered', position: null, offerExpiresAt: minutesLater(30).toISOString() });
      expect(await seatsLeft()).toBe(2);
    });

    it('offers to the earliest waitlister whose party fits', async () => {
      const { body: aliceBooking } = await book(alice, 2);
      await book(admin, 2);
      await join(bob, 3);
      await join(carol, 1);

      await cancel(alice, aliceBooking.id);

      expect((await mine(bob))[0].status).toBe('waiting');
      expect((await mine(carol))[0].status).toBe('offered');
      expect(await seatsLeft()).toBe(1);
    });

    it('relays seats added by an admin to the waitlist', async () => {
      await book(alice, 4);
      await join(bob, 2);

      const res = await request(ctx.app).post(`/api/events/${eventId}/add-seats`).set(auth(admin)).send({ seats: 5 });

      expect(res.body.seatsAvailable).toBe(3);
      expect((await mine(bob))[0].status).toBe('offered');
    });

    it('stops others from booking held seats', async () => {
      const { body: booking } = await book(alice, 4);
      await join(bob, 2);
      await cancel(alice, booking.id);

      const res = await book(carol, 3);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/only 2 seat/i);
    });

    it('makes no offers once the event has started', async () => {
      await book(alice, 4);
      await join(bob, 2);
      ctx.clock.now = new Date('2030-03-01T19:00:00.000Z');

      await request(ctx.app).post(`/api/events/${eventId}/add-seats`).set(auth(admin)).send({ seats: 5 });

      expect(await mine(bob)).toEqual([]);
    });
  });

  describe('claiming an offer', () => {
    let offerId: number;

    beforeEach(async () => {
      const { body: booking } = await book(alice, 4);
      await join(bob, 2);
      await cancel(alice, booking.id);
      offerId = (await mine(bob))[0].id;
    });

    it('turns the held seats into a confirmed booking', async () => {
      const res = await claim(bob, offerId);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ eventId, tickets: 2, totalPrice: 40, status: 'confirmed' });
      expect(await mine(bob)).toEqual([]);
      expect(await seatsLeft()).toBe(2);

      const bookings = (await request(ctx.app).get('/api/bookings/me').set(auth(bob))).body;
      expect(bookings).toHaveLength(1);
    });

    it("forbids claiming someone else's offer", async () => {
      expect((await claim(carol, offerId)).status).toBe(403);
    });

    it('returns 404 for an unknown entry', async () => {
      expect((await claim(bob, 999)).status).toBe(404);
    });

    it('rejects a claim after the hold expires and returns the seats', async () => {
      ctx.clock.now = minutesLater(31);

      const res = await claim(bob, offerId);

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/expired/i);
      expect(await seatsLeft()).toBe(4);
    });

    it('passes an expired hold on to the next person in line', async () => {
      await book(admin, 2); // take the public seats so Carol has to queue
      await join(carol, 2);
      ctx.clock.now = minutesLater(31);

      const [carolEntry] = await mine(carol);

      expect(carolEntry.status).toBe('offered');
      expect(carolEntry.offerExpiresAt).toBe(minutesLater(61).toISOString());
      expect(await mine(bob)).toEqual([]);
    });

    it('releases held seats to the next person when the holder leaves', async () => {
      await book(admin, 2);
      await join(carol, 2);

      await leave(bob);

      expect((await mine(carol))[0].status).toBe('offered');
    });

    it('cannot be claimed twice', async () => {
      await claim(bob, offerId);
      expect((await claim(bob, offerId)).status).toBe(409);
    });
  });
});
