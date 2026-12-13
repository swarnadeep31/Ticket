import { describe, it, expect, beforeEach } from 'bun:test';
import request from 'supertest';
import { buildTestApp, createAdminAndLogin, type TestContext } from './helpers/testApp.js';
import { eventPayload } from './helpers/fixtures.js';

describe('GET /api/events/search', () => {
  let ctx: TestContext;
  let token: string;

  const search = (query: Record<string, string | number>) =>
    request(ctx.app).get('/api/events/search').query(query).set('Authorization', `Bearer ${token}`);
  const codes = (body: { code: string }[]) => body.map((e) => e.code);

  beforeEach(async () => {
    ctx = await buildTestApp();
    token = await createAdminAndLogin(ctx);
    const seed = [
      eventPayload({ code: 'JAZZ', name: 'Smooth Jazz Evening', venue: 'Blue Note Hall', category: 'concert', startsAt: '2030-02-10T19:00:00.000Z', ticketPrice: 30 }),
      eventPayload({ code: 'DEVCON', name: 'DevCon 2030', venue: 'Expo Centre', category: 'conference', startsAt: '2030-03-15T09:00:00.000Z', ticketPrice: 250 }),
      eventPayload({ code: 'DERBY', name: 'City Derby', venue: 'Expo Stadium', category: 'sports', startsAt: '2030-04-20T15:00:00.000Z', ticketPrice: 75 }),
      eventPayload({ code: 'HAMLET', name: 'Hamlet', venue: 'Globe Theatre', category: 'theatre', startsAt: '2030-05-01T19:30:00.000Z', ticketPrice: 45.5 }),
    ];
    for (const event of seed) {
      await request(ctx.app).post('/api/events').set('Authorization', `Bearer ${token}`).send(event);
    }
  });

  it('returns all upcoming events when no filters are given', async () => {
    const res = await search({});
    expect(res.status).toBe(200);
    expect(codes(res.body)).toEqual(['JAZZ', 'DEVCON', 'DERBY', 'HAMLET']);
  });

  it('matches name as a case-insensitive substring', async () => {
    expect(codes((await search({ name: 'jazz' })).body)).toEqual(['JAZZ']);
  });

  it('matches venue as a case-insensitive substring', async () => {
    expect(codes((await search({ venue: 'expo' })).body)).toEqual(['DEVCON', 'DERBY']);
  });

  it('filters by exact category', async () => {
    expect(codes((await search({ category: 'theatre' })).body)).toEqual(['HAMLET']);
  });

  it('filters by an inclusive date range', async () => {
    const res = await search({ from: '2030-03-01', to: '2030-04-20' });
    expect(codes(res.body)).toEqual(['DEVCON', 'DERBY']);
  });

  it('filters by an inclusive price range', async () => {
    const res = await search({ minPrice: 30, maxPrice: 75 });
    expect(codes(res.body)).toEqual(['JAZZ', 'DERBY', 'HAMLET']);
  });

  it('combines filters with AND', async () => {
    const res = await search({ venue: 'expo', maxPrice: 100 });
    expect(codes(res.body)).toEqual(['DERBY']);
  });

  it('treats SQL wildcard characters literally', async () => {
    expect((await search({ name: '%' })).body).toEqual([]);
  });

  it('excludes events that have already started', async () => {
    ctx.clock.now = new Date('2030-03-01T00:00:00.000Z');
    expect(codes((await search({})).body)).toEqual(['DEVCON', 'DERBY', 'HAMLET']);
  });

  it.each([
    ['unknown category', { category: 'opera-on-ice' }],
    ['non-numeric price', { minPrice: 'cheap' }],
    ['invalid date', { from: 'yesterday' }],
    ['min price above max price', { minPrice: 100, maxPrice: 10 }],
    ['from date after to date', { from: '2030-05-01', to: '2030-01-01' }],
  ])('rejects %s with 400', async (_label, query) => {
    const res = await search(query as Record<string, string | number>);
    expect(res.status).toBe(400);
  });

  it('requires authentication', async () => {
    const res = await request(ctx.app).get('/api/events/search');
    expect(res.status).toBe(401);
  });
});
