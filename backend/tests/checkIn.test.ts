import { describe, it, expect, beforeEach } from 'bun:test';
import request from 'supertest';
import { buildTestApp, createAdminAndLogin, registerAndLogin, type TestContext } from './helpers/testApp.js';
import { eventPayload } from './helpers/fixtures.js';

const TICKET_CODE = /^STB-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/;
const EVENT_START = new Date('2030-03-01T19:00:00.000Z');
const hoursFromStart = (hours: number) => new Date(EVENT_START.getTime() + hours * 3_600_000);

describe('Digital stubs and door check-in', () => {
  let ctx: TestContext;
  let admin: string;
  let alice: string;
  let eventId: number;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const book = async (token: string, tickets: number) =>
    (await request(ctx.app).post(`/api/events/${eventId}/book`).set(auth(token)).send({ tickets })).body;
  const checkIn = (code: unknown, token = admin) =>
    request(ctx.app).post('/api/check-in').set(auth(token)).send({ code });

  beforeEach(async () => {
    ctx = await buildTestApp(new Date('2030-01-01T10:00:00.000Z'));
    admin = await createAdminAndLogin(ctx);
    alice = await registerAndLogin(ctx.app);
    const res = await request(ctx.app)
      .post('/api/events')
      .set(auth(admin))
      .send(eventPayload({ startsAt: EVENT_START.toISOString(), seatsAvailable: 20 }));
    eventId = res.body.id;
  });

  describe('ticket codes', () => {
    it('gives every booking a readable ticket code', async () => {
      const booking = await book(alice, 2);

      expect(booking.ticketCode).toMatch(TICKET_CODE);
      expect(booking.checkedInAt).toBeNull();
    });

    it('never repeats a ticket code', async () => {
      const codes = new Set<string>();
      for (let i = 0; i < 15; i++) codes.add((await book(alice, 1)).ticketCode);
      expect(codes.size).toBe(15);
    });

    it('shows the code in My bookings', async () => {
      const booking = await book(alice, 1);
      const mine = (await request(ctx.app).get('/api/bookings/me').set(auth(alice))).body;
      expect(mine[0].ticketCode).toBe(booking.ticketCode);
    });
  });

  describe('POST /api/check-in', () => {
    it('admits a valid ticket inside the check-in window and names the holder', async () => {
      const booking = await book(alice, 2);
      ctx.clock.now = hoursFromStart(-1);

      const res = await checkIn(booking.ticketCode);

      expect(res.status).toBe(200);
      expect(res.body.booking).toMatchObject({ id: booking.id, tickets: 2, checkedInAt: hoursFromStart(-1).toISOString() });
      expect(res.body.holder).toEqual({ name: 'Alice', email: 'alice@example.com' });
    });

    it('accepts codes typed in lower case or without dashes', async () => {
      const booking = await book(alice, 1);
      ctx.clock.now = hoursFromStart(0);
      const sloppy = booking.ticketCode.replace(/-/g, '').toLowerCase();

      expect((await checkIn(`  ${sloppy} `)).status).toBe(200);
    });

    it('refuses to admit the same ticket twice', async () => {
      const booking = await book(alice, 1);
      ctx.clock.now = hoursFromStart(-1);
      await checkIn(booking.ticketCode);

      const res = await checkIn(booking.ticketCode);

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already checked in/i);
      expect(res.body.details).toEqual({ checkedInAt: hoursFromStart(-1).toISOString() });
    });

    it('refuses cancelled bookings', async () => {
      const booking = await book(alice, 1);
      await request(ctx.app).post(`/api/bookings/${booking.id}/cancel`).set(auth(alice));
      ctx.clock.now = hoursFromStart(-1);

      const res = await checkIn(booking.ticketCode);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/cancelled/i);
    });

    it('does not open the doors more than 6 hours early', async () => {
      const booking = await book(alice, 1);
      ctx.clock.now = hoursFromStart(-7);

      const res = await checkIn(booking.ticketCode);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/check-in opens/i);
      expect(res.body.details).toEqual({ opensAt: hoursFromStart(-6).toISOString() });
    });

    it('closes check-in 12 hours after the start', async () => {
      const booking = await book(alice, 1);
      ctx.clock.now = hoursFromStart(13);

      const res = await checkIn(booking.ticketCode);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/check-in has closed/i);
    });

    it('returns 404 for a code that matches no ticket', async () => {
      const res = await checkIn('STB-2222-2222');
      expect(res.status).toBe(404);
      expect(res.body.error).toMatch(/no ticket/i);
    });

    it.each([undefined, '', 'hello', 'STB-1111-0000'])('rejects a malformed code (%s) with 400', async (code) => {
      expect((await checkIn(code)).status).toBe(400);
    });

    it('is for admins only', async () => {
      const booking = await book(alice, 1);
      expect((await checkIn(booking.ticketCode, alice)).status).toBe(403);
    });
  });

  it('stops a checked-in booking from being cancelled', async () => {
    const booking = await book(alice, 1);
    ctx.clock.now = hoursFromStart(-2);
    await checkIn(booking.ticketCode);

    const res = await request(ctx.app).post(`/api/bookings/${booking.id}/cancel`).set(auth(alice));

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/checked in/i);
    const mine = (await request(ctx.app).get('/api/bookings/me').set(auth(alice))).body;
    expect(mine[0].cancellable).toBe(false);
  });

  describe('GET /api/events/:id/attendance', () => {
    it('reports tickets booked versus admitted, ignoring cancellations', async () => {
      const first = await book(alice, 2);
      await book(alice, 3);
      const cancelled = await book(alice, 4);
      await request(ctx.app).post(`/api/bookings/${cancelled.id}/cancel`).set(auth(alice));
      ctx.clock.now = hoursFromStart(-1);
      await checkIn(first.ticketCode);

      const res = await request(ctx.app).get(`/api/events/${eventId}/attendance`).set(auth(admin));

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        eventId,
        bookings: 2,
        checkedInBookings: 1,
        ticketsBooked: 5,
        ticketsCheckedIn: 2,
      });
    });

    it('is for admins only', async () => {
      const res = await request(ctx.app).get(`/api/events/${eventId}/attendance`).set(auth(alice));
      expect(res.status).toBe(403);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).get('/api/events/999/attendance').set(auth(admin));
      expect(res.status).toBe(404);
    });
  });
});
