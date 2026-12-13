import { describe, it, expect, beforeEach } from 'bun:test';
import request from 'supertest';
import { buildTestApp, createAdminAndLogin, registerAndLogin, type TestContext } from './helpers/testApp.js';
import { eventPayload } from './helpers/fixtures.js';

describe('Wallet', () => {
  let ctx: TestContext;
  let admin: string;
  let alice: string;
  let eventId: number;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const wallet = async (token: string) => (await request(ctx.app).get('/api/wallet').set(auth(token))).body;
  const topUp = (token: string, amount: unknown) =>
    request(ctx.app).post('/api/wallet/top-up').set(auth(token)).send({ amount });
  const book = (token: string, tickets: number, id = eventId) =>
    request(ctx.app).post(`/api/events/${id}/book`).set(auth(token)).send({ tickets });
  const seatsLeft = async () => (await request(ctx.app).get(`/api/events/${eventId}`).set(auth(admin))).body.seatsAvailable;

  beforeEach(async () => {
    ctx = await buildTestApp();
    admin = await createAdminAndLogin(ctx);
    alice = await registerAndLogin(ctx.app, undefined, { credit: 0 });
    const res = await request(ctx.app)
      .post('/api/events')
      .set(auth(admin))
      .send(eventPayload({ ticketPrice: 25.5, seatsAvailable: 10 }));
    eventId = res.body.id;
  });

  it('starts empty', async () => {
    expect(await wallet(alice)).toEqual({ balance: 0, transactions: [] });
  });

  it('adds demo money and records the top-up', async () => {
    const res = await topUp(alice, 60);

    expect(res.status).toBe(201);
    expect(res.body.balance).toBe(60);
    const { balance, transactions } = await wallet(alice);
    expect(balance).toBe(60);
    expect(transactions).toEqual([
      {
        id: expect.any(Number),
        type: 'top_up',
        amount: 60,
        balanceAfter: 60,
        description: 'Demo top-up',
        bookingId: null,
        createdAt: '2030-01-01T10:00:00.000Z',
      },
    ]);
  });

  it.each([0, -5, 5000.01, 1.234, '20', undefined])('rejects a top-up of %p', async (amount) => {
    expect((await topUp(alice, amount)).status).toBe(400);
    expect((await wallet(alice)).balance).toBe(0);
  });

  it('pays for a booking from the wallet', async () => {
    await topUp(alice, 100);

    const res = await book(alice, 2);

    expect(res.status).toBe(201);
    const { balance, transactions } = await wallet(alice);
    expect(balance).toBe(49);
    expect(transactions[0]).toMatchObject({
      type: 'purchase',
      amount: -51,
      balanceAfter: 49,
      bookingId: res.body.id,
      description: expect.stringContaining('Rock Night'),
    });
  });

  it('refuses a booking the wallet cannot cover, changing nothing', async () => {
    await topUp(alice, 50);

    const res = await book(alice, 2);

    expect(res.status).toBe(402);
    expect(res.body.error).toMatch(/insufficient wallet balance/i);
    expect(res.body.details).toEqual({ required: 51, balance: 50 });
    expect(await seatsLeft()).toBe(10);
    expect((await wallet(alice)).balance).toBe(50);
    expect((await request(ctx.app).get('/api/bookings/me').set(auth(alice))).body).toEqual([]);
  });

  it('refunds the full price when a booking is cancelled', async () => {
    await topUp(alice, 100);
    const { body: booking } = await book(alice, 2);

    await request(ctx.app).post(`/api/bookings/${booking.id}/cancel`).set(auth(alice));

    const { balance, transactions } = await wallet(alice);
    expect(balance).toBe(100);
    expect(transactions[0]).toMatchObject({ type: 'refund', amount: 51, bookingId: booking.id });
  });

  it('refunds ticket holders when an upcoming event is deleted', async () => {
    await topUp(alice, 100);
    await book(alice, 3);

    await request(ctx.app).delete(`/api/events/${eventId}`).set(auth(admin));

    const { balance, transactions } = await wallet(alice);
    expect(balance).toBe(100);
    expect(transactions[0]).toMatchObject({ type: 'refund', amount: 76.5, description: expect.stringContaining('Rock Night') });
  });

  it('charges when held waitlist seats are claimed, and keeps the hold if the wallet is short', async () => {
    const bob = await registerAndLogin(ctx.app, { name: 'Bob', email: 'bob@example.com', password: 'Password1!' });
    const { body: bobBooking } = await book(bob, 10);
    await topUp(alice, 30);
    await request(ctx.app).post(`/api/events/${eventId}/waitlist`).set(auth(alice)).send({ tickets: 2 });
    await request(ctx.app).post(`/api/bookings/${bobBooking.id}/cancel`).set(auth(bob));
    const [offer] = (await request(ctx.app).get('/api/waitlist/me').set(auth(alice))).body;

    const short = await request(ctx.app).post(`/api/waitlist/${offer.id}/claim`).set(auth(alice));
    expect(short.status).toBe(402);
    expect((await request(ctx.app).get('/api/waitlist/me').set(auth(alice))).body[0].status).toBe('offered');

    await topUp(alice, 30);
    const paid = await request(ctx.app).post(`/api/waitlist/${offer.id}/claim`).set(auth(alice));
    expect(paid.status).toBe(201);
    expect((await wallet(alice)).balance).toBe(9);
  });

  it('requires authentication', async () => {
    expect((await request(ctx.app).get('/api/wallet')).status).toBe(401);
  });
});
