import { describe, it, expect, beforeEach } from 'bun:test';
import request from 'supertest';
import { buildTestApp, createAdminAndLogin, registerAndLogin, type TestContext } from './helpers/testApp.js';
import { eventPayload } from './helpers/fixtures.js';

describe('Bookings', () => {
  let ctx: TestContext;
  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;
  let eventId: number;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const book = (token: string, tickets: unknown, id = eventId) =>
    request(ctx.app).post(`/api/events/${id}/book`).set(auth(token)).send({ tickets });
  const seatsLeft = async (id = eventId) =>
    (await request(ctx.app).get(`/api/events/${id}`).set(auth(adminToken))).body.seatsAvailable;
  const cancel = (token: string, bookingId: number) =>
    request(ctx.app).post(`/api/bookings/${bookingId}/cancel`).set(auth(token));

  beforeEach(async () => {
    ctx = await buildTestApp(new Date('2030-01-01T10:00:00.000Z'));
    adminToken = await createAdminAndLogin(ctx);
    aliceToken = await registerAndLogin(ctx.app);
    bobToken = await registerAndLogin(ctx.app, { name: 'Bob', email: 'bob@example.com', password: 'Password1!' });
    const res = await request(ctx.app)
      .post('/api/events')
      .set(auth(adminToken))
      .send(eventPayload({ ticketPrice: 49.99, seatsAvailable: 10, startsAt: '2030-03-01T19:00:00.000Z' }));
    eventId = res.body.id;
  });

  describe('POST /api/events/:id/book', () => {
    it('creates a confirmed booking and decreases seats by the ticket count', async () => {
      const res = await book(aliceToken, 2);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(Number),
        eventId,
        tickets: 2,
        totalPrice: 99.98,
        status: 'confirmed',
        bookedAt: '2030-01-01T10:00:00.000Z',
      });
      expect(await seatsLeft()).toBe(8);
    });

    it('allows booking every remaining seat', async () => {
      expect((await book(aliceToken, 10)).status).toBe(201);
      expect(await seatsLeft()).toBe(0);
    });

    it('locks in the ticket price at the time of booking', async () => {
      const { body: booking } = await book(aliceToken, 3);
      await request(ctx.app).put(`/api/events/${eventId}`).set(auth(adminToken)).send({ ticketPrice: 500 });

      const mine = await request(ctx.app).get('/api/bookings/me').set(auth(aliceToken));
      expect(mine.body[0]).toMatchObject({ id: booking.id, totalPrice: 149.97 });
    });

    it.each([
      ['zero', 0],
      ['negative', -2],
      ['fractional', 1.5],
      ['a string', '2'],
      ['missing', undefined],
    ])('rejects a %s ticket count with 400 and leaves seats unchanged', async (_label, tickets) => {
      const res = await book(aliceToken, tickets);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/tickets/i);
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects more tickets than seats available with 400 and leaves seats unchanged', async () => {
      const res = await book(aliceToken, 11);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/only 10 seat/i);
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects booking a sold-out event', async () => {
      await book(aliceToken, 10);
      const res = await book(bobToken, 1);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/sold out/i);
    });

    it('rejects booking an event that has already started', async () => {
      ctx.clock.now = new Date('2030-03-01T19:00:00.000Z');
      const res = await book(aliceToken, 1);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already started|past/i);
      expect(await seatsLeft()).toBe(10);
    });

    it('returns 404 for an unknown event', async () => {
      expect((await book(aliceToken, 1, 999)).status).toBe(404);
    });

    it('requires authentication', async () => {
      const res = await request(ctx.app).post(`/api/events/${eventId}/book`).send({ tickets: 1 });
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    const addSeats = (token: string, seats: unknown, id = eventId) =>
      request(ctx.app).post(`/api/events/${id}/add-seats`).set(auth(token)).send({ seats });

    it('lets an admin add seats', async () => {
      const res = await addSeats(adminToken, 50);

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it('reopens a sold-out event for booking', async () => {
      await book(aliceToken, 10);
      await addSeats(adminToken, 5);
      expect((await book(bobToken, 5)).status).toBe(201);
    });

    it.each([0, -5, 2.5, 'ten', undefined])('rejects %s seats with 400', async (seats) => {
      const res = await addSeats(adminToken, seats);
      expect(res.status).toBe(400);
      expect(await seatsLeft()).toBe(10);
    });

    it('forbids regular users with 403', async () => {
      expect((await addSeats(aliceToken, 5)).status).toBe(403);
    });

    it('returns 404 for an unknown event', async () => {
      expect((await addSeats(adminToken, 5, 999)).status).toBe(404);
    });
  });

  describe('GET /api/bookings/me', () => {
    it("returns only the caller's bookings, newest first, with event details", async () => {
      await book(aliceToken, 1);
      ctx.clock.now = new Date('2030-01-02T10:00:00.000Z');
      await book(aliceToken, 2);
      await book(bobToken, 3);

      const res = await request(ctx.app).get('/api/bookings/me').set(auth(aliceToken));

      expect(res.status).toBe(200);
      expect(res.body.map((b: { tickets: number }) => b.tickets)).toEqual([2, 1]);
      expect(res.body[0].event).toMatchObject({ id: eventId, name: 'Rock Night', venue: 'Madison Arena' });
      expect(res.body[0].cancellable).toBe(true);
    });

    it('returns an empty list when the user has no bookings', async () => {
      const res = await request(ctx.app).get('/api/bookings/me').set(auth(bobToken));
      expect(res.body).toEqual([]);
    });

    it('marks bookings as not cancellable once the event has started', async () => {
      await book(aliceToken, 1);
      ctx.clock.now = new Date('2030-03-02T00:00:00.000Z');

      const res = await request(ctx.app).get('/api/bookings/me').set(auth(aliceToken));
      expect(res.body[0].cancellable).toBe(false);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels the booking and returns its tickets to the event', async () => {
      const { body: booking } = await book(aliceToken, 4);

      const res = await cancel(aliceToken, booking.id);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: booking.id, status: 'cancelled', cancellable: false });
      expect(await seatsLeft()).toBe(10);
    });

    it("forbids cancelling someone else's booking", async () => {
      const { body: booking } = await book(aliceToken, 4);

      const res = await cancel(bobToken, booking.id);

      expect(res.status).toBe(403);
      expect(await seatsLeft()).toBe(6);
    });

    it('does not let an admin cancel on behalf of a user', async () => {
      const { body: booking } = await book(aliceToken, 1);
      expect((await cancel(adminToken, booking.id)).status).toBe(403);
    });

    it('rejects cancelling twice with 409 and does not return seats again', async () => {
      const { body: booking } = await book(aliceToken, 4);
      await cancel(aliceToken, booking.id);

      const res = await cancel(aliceToken, booking.id);

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already cancelled/i);
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects cancelling after the event has started', async () => {
      const { body: booking } = await book(aliceToken, 4);
      ctx.clock.now = new Date('2030-03-01T19:00:00.000Z');

      const res = await cancel(aliceToken, booking.id);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already started/i);
    });

    it('returns 404 for an unknown booking', async () => {
      expect((await cancel(aliceToken, 999)).status).toBe(404);
    });
  });

  it('removes bookings when their event is deleted', async () => {
    await book(aliceToken, 1);
    const del = await request(ctx.app).delete(`/api/events/${eventId}`).set(auth(adminToken));
    expect(del.status).toBe(204);

    const mine = await request(ctx.app).get('/api/bookings/me').set(auth(aliceToken));
    expect(mine.body).toEqual([]);
  });
});
