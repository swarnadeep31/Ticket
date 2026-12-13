import type { BookingRepository, BookingWithEvent } from '../repositories/bookingRepository.js';
import type { EventCategory } from '../repositories/eventRepository.js';
import { fromCents, toCents } from '../money.js';
import { evaluateBadges, type Badge } from './badges.js';

export interface Stub {
  bookingId: number;
  ticketCode: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  checkedInAt: string | null;
  event: BookingWithEvent['event'];
}

export interface StubWall {
  stubs: Stub[];
  stats: {
    eventsAttended: number;
    ticketsTotal: number;
    totalSpent: number;
    venuesVisited: number;
    categoriesExplored: number;
    favouriteCategory: EventCategory | null;
    upcoming: number;
  };
  badges: Badge[];
}

/**
 * The Stub Wall: a user's history of events they actually went to (confirmed
 * bookings whose event has started), presented as collectible stubs with
 * lifetime stats and badges.
 */
export class StubWallService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly now: () => Date,
  ) {}

  async forUser(userId: number): Promise<StubWall> {
    const now = this.now();
    const confirmed = (await this.bookings.listByUser(userId)).filter((b) => b.status === 'confirmed');
    const attended = confirmed
      .filter((b) => new Date(b.event.startsAt) <= now)
      .sort((a, b) => b.event.startsAt.localeCompare(a.event.startsAt));

    return {
      stubs: attended.map((b) => ({
        bookingId: b.id,
        ticketCode: b.ticketCode,
        tickets: b.tickets,
        totalPrice: b.totalPrice,
        bookedAt: b.bookedAt,
        checkedInAt: b.checkedInAt,
        event: b.event,
      })),
      stats: {
        eventsAttended: attended.length,
        ticketsTotal: attended.reduce((sum, b) => sum + b.tickets, 0),
        totalSpent: fromCents(attended.reduce((sum, b) => sum + toCents(b.totalPrice), 0)),
        venuesVisited: new Set(attended.map((b) => b.event.venue.trim().toLowerCase())).size,
        categoriesExplored: new Set(attended.map((b) => b.event.category)).size,
        favouriteCategory: favouriteCategory(attended),
        upcoming: confirmed.length - attended.length,
      },
      badges: evaluateBadges(
        attended.map((b) => ({
          tickets: b.tickets,
          category: b.event.category,
          venue: b.event.venue,
          startsAt: b.event.startsAt,
          bookedAt: b.bookedAt,
          checkedInAt: b.checkedInAt,
        })),
      ),
    };
  }
}

/** Most-attended category; ties go to whichever was seen most recently. Expects newest-first input. */
function favouriteCategory(attendedNewestFirst: BookingWithEvent[]): EventCategory | null {
  const counts = new Map<EventCategory, number>();
  for (const b of attendedNewestFirst) counts.set(b.event.category, (counts.get(b.event.category) ?? 0) + 1);
  let best: EventCategory | null = null;
  // Map preserves insertion order (newest first), so a strict ">" keeps the most recent on ties.
  for (const [category, count] of counts) if (best === null || count > counts.get(best)!) best = category;
  return best;
}
