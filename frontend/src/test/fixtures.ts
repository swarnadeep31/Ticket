import type { Booking, EventItem, StubWall, WaitlistEntry } from '../api/types';

export const NOW = new Date('2030-01-01T10:00:00.000Z');

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: 'ROCK-2030',
  name: 'Rock Night',
  venue: 'Madison Arena',
  category: 'concert',
  startsAt: '2030-03-01T19:00:00.000Z',
  ticketPrice: 49.99,
  seatsAvailable: 10,
  ownerId: null,
  ...overrides,
});

export const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 11,
  userId: 1,
  eventId: 1,
  tickets: 2,
  totalPrice: 99.98,
  status: 'confirmed',
  bookedAt: '2030-01-01T09:00:00.000Z',
  cancelledAt: null,
  cancellable: true,
  ticketCode: 'STB-7KQ2-M9XD',
  checkedInAt: null,
  event: {
    id: 1,
    code: 'ROCK-2030',
    name: 'Rock Night',
    venue: 'Madison Arena',
    category: 'concert',
    startsAt: '2030-03-01T19:00:00.000Z',
  },
  ...overrides,
});

export const makeWaitlistEntry = (overrides: Partial<WaitlistEntry> = {}): WaitlistEntry => ({
  id: 21,
  userId: 1,
  eventId: 1,
  tickets: 2,
  status: 'waiting',
  joinedAt: '2030-01-01T09:00:00.000Z',
  offeredAt: null,
  offerExpiresAt: null,
  bookingId: null,
  position: 3,
  event: {
    id: 1,
    code: 'ROCK-2030',
    name: 'Rock Night',
    venue: 'Madison Arena',
    category: 'concert',
    startsAt: '2030-03-01T19:00:00.000Z',
    ticketPrice: 49.99,
  },
  ...overrides,
});

export const makeStubWall = (overrides: Partial<StubWall> = {}): StubWall => ({
  stubs: [
    {
      bookingId: 5,
      ticketCode: 'STB-AAAA-BBBB',
      tickets: 2,
      totalPrice: 90,
      bookedAt: '2029-10-01T10:00:00.000Z',
      checkedInAt: '2029-11-01T19:30:00.000Z',
      event: { id: 9, code: 'ECHO', name: 'Echo Park Sessions', venue: 'Harbour Arena', category: 'concert', startsAt: '2029-11-01T20:00:00.000Z' },
    },
  ],
  stats: {
    eventsAttended: 1,
    ticketsTotal: 2,
    totalSpent: 90,
    venuesVisited: 1,
    categoriesExplored: 1,
    favouriteCategory: 'concert',
    upcoming: 3,
  },
  badges: [
    { id: 'opening-night', name: 'Opening Night', description: 'Go to your first event', earned: true, progress: { current: 1, target: 1 } },
    { id: 'regular', name: 'Regular', description: 'Go to 5 events', earned: false, progress: { current: 1, target: 5 } },
  ],
  ...overrides,
});
