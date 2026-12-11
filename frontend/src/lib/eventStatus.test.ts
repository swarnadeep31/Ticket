import { describe, it, expect } from 'vitest';
import { bookingBlockReason, hasStarted, isSoldOut } from './eventStatus';
import { makeEvent, NOW } from '../test/fixtures';

describe('event status helpers', () => {
  it('detects sold-out events', () => {
    expect(isSoldOut(makeEvent({ seatsAvailable: 0 }))).toBe(true);
    expect(isSoldOut(makeEvent({ seatsAvailable: 1 }))).toBe(false);
  });

  it('treats an event starting exactly now as started', () => {
    expect(hasStarted(makeEvent({ startsAt: NOW.toISOString() }), NOW)).toBe(true);
    expect(hasStarted(makeEvent(), NOW)).toBe(false);
  });

  it('explains why an event cannot be booked, preferring "started"', () => {
    expect(bookingBlockReason(makeEvent(), NOW)).toBeNull();
    expect(bookingBlockReason(makeEvent({ seatsAvailable: 0 }), NOW)).toBe('Sold out');
    expect(bookingBlockReason(makeEvent({ seatsAvailable: 0, startsAt: '2029-01-01T00:00:00Z' }), NOW)).toBe(
      'Event started',
    );
  });
});
