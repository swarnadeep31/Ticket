/** A valid event payload two months after the default test clock. */
export const eventPayload = (overrides: Record<string, unknown> = {}) => ({
  code: 'ROCK-2030',
  name: 'Rock Night',
  venue: 'Madison Arena',
  category: 'concert',
  startsAt: '2030-03-01T19:00:00.000Z',
  ticketPrice: 49.99,
  seatsAvailable: 100,
  ...overrides,
});
