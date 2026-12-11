import type { EventItem } from '../api/types';

export const isSoldOut = (event: Pick<EventItem, 'seatsAvailable'>): boolean => event.seatsAvailable <= 0;

export const hasStarted = (event: Pick<EventItem, 'startsAt'>, now: Date): boolean =>
  new Date(event.startsAt).getTime() <= now.getTime();

/** Why the event can't be booked right now, or null if it can. Mirrors the API's rules. */
export function bookingBlockReason(event: EventItem, now: Date): string | null {
  if (hasStarted(event, now)) return 'Event started';
  if (isSoldOut(event)) return 'Sold out';
  return null;
}
