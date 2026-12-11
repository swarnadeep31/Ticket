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
  allocate(eventId: number): void;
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

  join(userId: number, eventId: number, tickets: number): WaitlistView {
    return inTransaction(this.db, () => {
      const event = this.requireUpcomingEvent(eventId, 'This event has already started');
      if (event.seatsAvailable >= tickets) {
        throw new ValidationError('Seats are available for your party, so book them directly');
      }
      if (this.waitlist.findActive(userId, eventId)) {
        throw new ConflictError('You are already on the waitlist for this event');
      }
      const entry = this.waitlist.create({ userId, eventId, tickets, joinedAt: this.now().toISOString() });
      return this.toView(entry.id, userId);
    });
  }

  leave(userId: number, eventId: number): void {
    inTransaction(this.db, () => {
      const entry = this.waitlist.findActive(userId, eventId);
      if (!entry) throw new NotFoundError('You are not on the waitlist for this event');
      this.waitlist.setStatus(entry.id, 'left');
      if (entry.status === 'offered') this.releaseHold(entry);
    });
  }

  listForUser(userId: number): WaitlistView[] {
    return this.waitlist
      .listActiveByUser(userId, this.now())
      .map((entry) => ({ ...entry, position: entry.status === 'waiting' ? this.waitlist.position(entry) : null }));
  }

  /** Converts a held offer into a confirmed booking at the current ticket price. */
  claim(userId: number, entryId: number): BookingView {
    return inTransaction(this.db, () => {
      const entry = this.waitlist.findById(entryId);
      if (!entry) throw new NotFoundError(`Waitlist entry ${entryId} not found`);
      if (entry.userId !== userId) throw new ForbiddenError('You can only claim your own offers');
      if (entry.status === 'expired' || (entry.status === 'offered' && this.isExpired(entry))) {
        throw new ConflictError('This offer has expired and the seats were passed on');
      }
      if (entry.status !== 'offered') throw new ConflictError('There is no open offer to claim');
      const event = this.requireUpcomingEvent(entry.eventId, 'This event has already started');

      const totalPriceCents = toCents(event.ticketPrice) * entry.tickets;
      const booking = this.bookings.create({
        userId,
        eventId: event.id,
        tickets: entry.tickets,
        totalPriceCents,
        bookedAt: this.now().toISOString(),
      });
      // A short wallet rolls the claim back; the hold stays until it expires.
      this.wallet.charge(userId, totalPriceCents, `${entry.tickets} × ${event.name} (Seat Relay)`, booking.id);
      this.waitlist.setStatus(entry.id, 'claimed', booking.id);
      return toBookingView(booking, this.now());
    });
  }

  allocate(eventId: number): void {
    const event = this.events.findById(eventId);
    if (!event || this.hasStarted(event)) return;

    let seats = event.seatsAvailable;
    for (let next = this.waitlist.nextFitting(eventId, seats); next; next = this.waitlist.nextFitting(eventId, seats)) {
      this.events.adjustSeats(eventId, -next.tickets);
      const offeredAt = this.now();
      const expiresAt = new Date(offeredAt.getTime() + this.holdMinutes * 60_000);
      this.waitlist.markOffered(next.id, offeredAt.toISOString(), expiresAt.toISOString());
      seats -= next.tickets;
    }
  }

  /** Expires overdue holds and relays their seats onwards. */
  sweepExpired(): void {
    const expired = this.waitlist.listExpiredOffers(this.now());
    if (expired.length === 0) return;
    inTransaction(this.db, () => {
      for (const entry of expired) {
        this.waitlist.setStatus(entry.id, 'expired');
        this.releaseHold(entry);
      }
    });
  }

  private releaseHold(entry: WaitlistEntry): void {
    this.events.adjustSeats(entry.eventId, entry.tickets);
    this.allocate(entry.eventId);
  }

  private requireUpcomingEvent(eventId: number, startedMessage: string): Event {
    const event = this.events.findById(eventId);
    if (!event) throw new NotFoundError(`Event ${eventId} not found`);
    if (this.hasStarted(event)) throw new ValidationError(startedMessage);
    return event;
  }

  private toView(entryId: number, userId: number): WaitlistView {
    return this.listForUser(userId).find((e) => e.id === entryId)!;
  }

  private hasStarted(event: Event): boolean {
    return new Date(event.startsAt) <= this.now();
  }

  private isExpired(entry: WaitlistEntry): boolean {
    return entry.offerExpiresAt !== null && new Date(entry.offerExpiresAt) <= this.now();
  }
}
