import { inTransaction, type Database } from '../db/database.js';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../errors.js';
import { toCents } from '../money.js';
import type { BookingRepository, BookingWithEvent } from '../repositories/bookingRepository.js';
import type { Event, EventRepository } from '../repositories/eventRepository.js';
import type { SeatReleaseHandler } from './waitlistService.js';
import type { WalletService } from './walletService.js';
import type { Actor } from '../repositories/userRepository.js';
import { assertCanManageEvent } from './permissions.js';

/** A booking as returned by the API, including whether it may still be cancelled. */
export interface BookingView extends BookingWithEvent {
  cancellable: boolean;
}

const hasStarted = (startsAt: string, now: Date) => new Date(startsAt) <= now;

export const toBookingView = (booking: BookingWithEvent, now: Date): BookingView => ({
  ...booking,
  cancellable:
    booking.status === 'confirmed' && booking.checkedInAt === null && !hasStarted(booking.event.startsAt, now),
});

/**
 * Booking rules. Seat changes and booking writes happen in one transaction,
 * and seat updates are conditional, so concurrent requests cannot oversell.
 */
export class BookingService {
  constructor(
    private readonly db: Database,
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly now: () => Date,
    private readonly wallet: WalletService,
    /** Notified whenever seats are freed, so the waitlist gets first refusal. */
    private readonly seatRelease: SeatReleaseHandler = { allocate: () => {} },
  ) {}

  book(userId: number, eventId: number, tickets: number): BookingView {
    return inTransaction(this.db, () => {
      const event = this.requireEvent(eventId);
      if (this.hasStarted(event.startsAt)) {
        throw new ValidationError('This event has already started and can no longer be booked');
      }

      if (event.seatsAvailable === 0) {
        throw new ValidationError('This event is sold out');
      }
      if (tickets > event.seatsAvailable) {
        throw new ValidationError(
          `tickets: only ${event.seatsAvailable} seat(s) are available for this event`,
        );
      }
      if (!this.events.adjustSeats(eventId, -tickets)) {
        throw new ValidationError('Not enough seats available');
      }

      const totalPriceCents = toCents(event.ticketPrice) * tickets;
      const booking = this.bookings.create({
        userId,
        eventId,
        tickets,
        totalPriceCents,
        bookedAt: this.now().toISOString(),
      });
      // Throws 402 if the wallet can't cover it, rolling back the seats and booking.
      this.wallet.charge(userId, totalPriceCents, `${tickets} × ${event.name}`, booking.id);
      return this.toView(booking);
    });
  }

  addSeats(eventId: number, seats: number, actor: Actor): Event {
    return inTransaction(this.db, () => {
      assertCanManageEvent(this.requireEvent(eventId), actor);
      this.events.adjustSeats(eventId, seats);
      this.seatRelease.allocate(eventId);
      return this.events.findById(eventId)!;
    });
  }

  listForUser(userId: number): BookingView[] {
    return this.bookings.listByUser(userId).map((b) => this.toView(b));
  }

  cancel(userId: number, bookingId: number): BookingView {
    return inTransaction(this.db, () => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) throw new NotFoundError(`Booking ${bookingId} not found`);
      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }
      if (booking.status === 'cancelled') {
        throw new ConflictError('This booking is already cancelled');
      }
      if (booking.checkedInAt) {
        throw new ConflictError('This ticket has already been checked in and can no longer be cancelled');
      }
      if (this.hasStarted(booking.event.startsAt)) {
        throw new ValidationError('This event has already started; the booking can no longer be cancelled');
      }

      this.bookings.markCancelled(bookingId, this.now().toISOString());
      this.wallet.refund(userId, toCents(booking.totalPrice), `Cancelled: ${booking.event.name}`, booking.id);
      this.events.adjustSeats(booking.eventId, booking.tickets);
      this.seatRelease.allocate(booking.eventId);
      return this.toView(this.bookings.findById(bookingId)!);
    });
  }

  private requireEvent(eventId: number): Event {
    const event = this.events.findById(eventId);
    if (!event) throw new NotFoundError(`Event ${eventId} not found`);
    return event;
  }

  private hasStarted(startsAt: string): boolean {
    return hasStarted(startsAt, this.now());
  }

  private toView(booking: BookingWithEvent): BookingView {
    return toBookingView(booking, this.now());
  }
}
