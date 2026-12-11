import type { Booking, EventItem } from '../api/types';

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
