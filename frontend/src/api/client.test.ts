import { describe, it, expect } from 'vitest';
import { ApiError, apiRequest } from './client';
import { mockFetch } from '../test/mockFetch';

describe('apiRequest', () => {
  it('sends JSON with the bearer token and parses the response', async () => {
    const fetchMock = mockFetch({ 'POST /api/things': () => ({ status: 201, body: { ok: true } }) });

    const result = await apiRequest('/api/things', { method: 'POST', body: { a: 1 }, token: 'abc' });

    expect(result).toEqual({ ok: true });
    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer abc');
    expect(init?.body).toBe('{"a":1}');
  });

  it('returns undefined for 204 responses', async () => {
    mockFetch({ 'DELETE /api/things/1': () => ({ status: 204 }) });
    await expect(apiRequest('/api/things/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('throws an ApiError carrying the server message and status', async () => {
    mockFetch({ 'GET /api/things': () => ({ status: 409, body: { error: 'Event code already exists' } }) });

    const error = await apiRequest('/api/things').catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, message: 'Event code already exists' });
  });

  it('exposes structured error details when the server sends them', async () => {
    mockFetch({ 'POST /api/check-in': () => ({ status: 409, body: { error: 'Nope', details: { checkedInAt: 'x' } } }) });

    const error = (await apiRequest('/api/check-in', { method: 'POST', body: {} }).catch((e) => e)) as ApiError;

    expect(error.details).toEqual({ checkedInAt: 'x' });
  });
});
