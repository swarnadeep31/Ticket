import { inTransaction, type Database } from '../db/database.js';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../errors.js';
import { toCents } from '../money.js';
import type { BookingRepository } from '../repositories/bookingRepository.js';
import type { Event, EventRepository } from '../repositories/eventRepository.js';
import type {
  WaitlistEntry,
  WaitlistEntryWithEvent,
  WaitlistRepository,
} from '../repositories/waitlistRepository.js';
import { toBookingView, type BookingView } from './bookingService.js';
import type { WalletService } from './walletService.js';

/** How long freed seats are held for a waitlister before passing them on. */
export const DEFAULT_HOLD_MINUTES = 30;

export interface WaitlistView extends WaitlistEntryWithEvent {
  /** Place in line while waiting; null once seats have been offered. */
  position: number | null;
}

/** Anything that must react when seats on an event become free. */
export interface SeatReleaseHandler {
  /** Offers newly free seats to the waitlist. Must be called inside a transaction. */
  allocate(eventId: number): Promise<void>;
}

/**
 * Seat Relay: a fair waitlist for busy events.
 *
 * Whenever seats are freed, they are held for the earliest waitlister whose
 * party fits ("first fit"), for a limited time. Held seats are removed from
 * the public seat count, so nobody can snipe them. If the holder does not
 * claim in time, or leaves, the seats relay to the next person in line,
 * and only reach the public pool when nobody waiting can use them.
 *
 * Expiry is lazy: `sweepExpired` runs before each request that reads or
 * changes seats, so no background job is needed.
 */
export class WaitlistService implements SeatReleaseHandler {
  constructor(
    private readonly db: Database,
    private readonly events: EventRepository,
    private readonly waitlist: WaitlistRepository,
    private readonly bookings: BookingRepository,
    private readonly now: () => Date,
    private readonly wallet: WalletService,
    private readonly holdMinutes = DEFAULT_HOLD_MINUTES,
  ) {}

  join(userId: number, eventId: number, tickets: number): Promise<WaitlistView> {
    return inTransaction(this.db, async () => {
      const event = await this.requireUpcomingEvent(eventId, 'This event has already started');
      if (event.seatsAvailable >= tickets) {
        throw new ValidationError('Seats are available for your party, so book them directly');
      }
      if (await this.waitlist.findActive(userId, eventId)) {
        throw new ConflictError('You are already on the waitlist for this event');
      }
      const entry = await this.waitlist.create({ userId, eventId, tickets, joinedAt: this.now().toISOString() });
      return (await this.listForUser(userId)).find((e) => e.id === entry.id)!;
    });
  }

  leave(userId: number, eventId: number): Promise<void> {
    return inTransaction(this.db, async () => {
      const entry = await this.waitlist.findActive(userId, eventId);
      if (!entry) throw new NotFoundError('You are not on the waitlist for this event');
      await this.waitlist.setStatus(entry.id, 'left');
      if (entry.status === 'offered') await this.releaseHold(entry);
    });
  }

  async listForUser(userId: number): Promise<WaitlistView[]> {
    const entries = await this.waitlist.listActiveByUser(userId, this.now());
    const views: WaitlistView[] = [];
    for (const entry of entries) {
      views.push({ ...entry, position: entry.status === 'waiting' ? await this.waitlist.position(entry) : null });
    }
    return views;
  }

  /** Converts a held offer into a paid, confirmed booking at the current ticket price. */
  claim(userId: number, entryId: number): Promise<BookingView> {
    return inTransaction(this.db, async () => {
      const entry = await this.waitlist.findById(entryId);
      if (!entry) throw new NotFoundError(`Waitlist entry ${entryId} not found`);
      if (entry.userId !== userId) throw new ForbiddenError('You can only claim your own offers');
      if (entry.status === 'expired' || (entry.status === 'offered' && this.isExpired(entry))) {
        throw new ConflictError('This offer has expired and the seats were passed on');
      }
      if (entry.status !== 'offered') throw new ConflictError('There is no open offer to claim');
      const event = await this.requireUpcomingEvent(entry.eventId, 'This event has already started');

      const totalPriceCents = toCents(event.ticketPrice) * entry.tickets;
      const booking = await this.bookings.create({
        userId,
        eventId: event.id,
        tickets: entry.tickets,
        totalPriceCents,
        bookedAt: this.now().toISOString(),
      });
      // A short wallet rolls the claim back; the hold stays until it expires.
      await this.wallet.charge(userId, totalPriceCents, `${entry.tickets} × ${event.name} (Seat Relay)`, booking.id);
      await this.waitlist.setStatus(entry.id, 'claimed', booking.id);
      return toBookingView(booking, this.now());
    });
  }

  async allocate(eventId: number): Promise<void> {
    const event = await this.events.findById(eventId);
    if (!event || this.hasStarted(event)) return;

    let seats = event.seatsAvailable;
    for (
      let next = await this.waitlist.nextFitting(eventId, seats);
      next;
      next = await this.waitlist.nextFitting(eventId, seats)
    ) {
      await this.events.adjustSeats(eventId, -next.tickets);
      const offeredAt = this.now();
      const expiresAt = new Date(offeredAt.getTime() + this.holdMinutes * 60_000);
      await this.waitlist.markOffered(next.id, offeredAt.toISOString(), expiresAt.toISOString());
      seats -= next.tickets;
    }
  }

  /** Expires overdue holds and relays their seats onwards. */
  async sweepExpired(): Promise<void> {
    const expired = await this.waitlist.listExpiredOffers(this.now());
    if (expired.length === 0) return;
    await inTransaction(this.db, async () => {
      for (const entry of expired) {
        await this.waitlist.setStatus(entry.id, 'expired');
        await this.releaseHold(entry);
      }
    });
  }

  private async releaseHold(entry: WaitlistEntry): Promise<void> {
    await this.events.adjustSeats(entry.eventId, entry.tickets);
    await this.allocate(entry.eventId);
  }

  private async requireUpcomingEvent(eventId: number, startedMessage: string): Promise<Event> {
    const event = await this.events.findById(eventId);
    if (!event) throw new NotFoundError(`Event ${eventId} not found`);
    if (this.hasStarted(event)) throw new ValidationError(startedMessage);
    return event;
  }

  private hasStarted(event: Event): boolean {
    return new Date(event.startsAt) <= this.now();
  }

  private isExpired(entry: WaitlistEntry): boolean {
    return entry.offerExpiresAt !== null && new Date(entry.offerExpiresAt) <= this.now();
  }
}
