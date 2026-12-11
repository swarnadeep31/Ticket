import { describe, it, expect } from 'bun:test';
import { evaluateBadges, type AttendedStub } from '../src/services/badges.js';

const stub = (overrides: Partial<AttendedStub> = {}): AttendedStub => ({
  tickets: 1,
  category: 'concert',
  venue: 'Arena',
  startsAt: '2030-02-01T19:00:00.000Z',
  bookedAt: '2030-01-25T10:00:00.000Z',
  checkedInAt: null,
  ...overrides,
});

const badge = (stubs: AttendedStub[], id: string) => evaluateBadges(stubs).find((b) => b.id === id)!;

describe('evaluateBadges', () => {
  it('returns every badge, unearned, for a newcomer', () => {
    const badges = evaluateBadges([]);
    expect(badges.length).toBeGreaterThanOrEqual(6);
    expect(badges.every((b) => !b.earned && b.progress.current === 0)).toBe(true);
  });

  it('awards Opening Night for the first event', () => {
    expect(badge([stub()], 'opening-night')).toMatchObject({ earned: true, progress: { current: 1, target: 1 } });
  });

  it('tracks progress towards Regular (5 events)', () => {
    expect(badge([stub(), stub(), stub()], 'regular')).toMatchObject({ earned: false, progress: { current: 3, target: 5 } });
    expect(badge(Array.from({ length: 6 }, () => stub()), 'regular').progress).toEqual({ current: 5, target: 5 });
  });

  it('counts distinct categories for Genre Hopper', () => {
    const stubs = [stub(), stub({ category: 'concert' }), stub({ category: 'sports' }), stub({ category: 'theatre' })];
    expect(badge(stubs, 'genre-hopper')).toMatchObject({ earned: true, progress: { current: 3, target: 3 } });
  });

  it('counts distinct venues, ignoring case, for Venue Hopper', () => {
    const stubs = [stub({ venue: 'Arena' }), stub({ venue: 'arena ' }), stub({ venue: 'Playhouse' })];
    expect(badge(stubs, 'venue-hopper').progress).toEqual({ current: 2, target: 3 });
  });

  it('awards Bring the Crew for a single booking of 4+ tickets', () => {
    expect(badge([stub({ tickets: 3 }), stub({ tickets: 3 })], 'bring-the-crew').earned).toBe(false);
    expect(badge([stub({ tickets: 6 })], 'bring-the-crew')).toMatchObject({ earned: true, progress: { current: 4, target: 4 } });
  });

  it('awards Early Bird for booking 30+ days ahead', () => {
    const early = stub({ bookedAt: '2030-01-01T19:00:00.000Z', startsAt: '2030-02-05T19:00:00.000Z' });
    const late = stub({ bookedAt: '2030-01-20T19:00:00.000Z', startsAt: '2030-02-05T19:00:00.000Z' });
    expect(badge([late], 'early-bird')).toMatchObject({ earned: false, progress: { current: 16, target: 30 } });
    expect(badge([late, early], 'early-bird').earned).toBe(true);
  });

  it('awards Culture Vulture for two theatre nights', () => {
    expect(badge([stub({ category: 'theatre' }), stub({ category: 'theatre' })], 'culture-vulture').earned).toBe(true);
  });

  it('awards Scanned In for three door check-ins', () => {
    const scanned = stub({ checkedInAt: '2030-02-01T18:30:00.000Z' });
    expect(badge([scanned, scanned, stub()], 'scanned-in').progress).toEqual({ current: 2, target: 3 });
  });
});
