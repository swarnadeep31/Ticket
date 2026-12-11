import { inTransaction, type Database } from '../db/database.js';
import { ConflictError, NotFoundError, ValidationError } from '../errors.js';
import { toCents } from '../money.js';
import type { BookingRepository } from '../repositories/bookingRepository.js';
import type { WalletService } from './walletService.js';
import type {
  Event,
  EventChanges,
  EventFilters,
  EventRepository,
  NewEvent,
} from '../repositories/eventRepository.js';

/** Business rules for managing events. */
export class EventService {
  constructor(
    private readonly db: Database,
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly wallet: WalletService,
    private readonly now: () => Date,
  ) {}

  create(input: NewEvent): Event {
    this.assertInFuture(input.startsAt);
    this.assertCodeAvailable(input.code);
    return this.events.create(input);
  }

  listUpcoming(): Event[] {
    return this.events.listUpcoming(this.now());
  }

  search(filters: EventFilters): Event[] {
    return this.events.searchUpcoming(this.now(), filters);
  }

  getById(id: number): Event {
    const event = this.events.findById(id);
    if (!event) throw new NotFoundError(`Event ${id} not found`);
    return event;
  }

  update(id: number, changes: EventChanges): Event {
    this.getById(id);
    if (changes.startsAt) this.assertInFuture(changes.startsAt);
    if (changes.code) this.assertCodeAvailable(changes.code, id);
    return this.events.update(id, changes)!;
  }

  /** Deletes an event; if it hasn't started, every ticket holder is refunded in full. */
  delete(id: number): void {
    inTransaction(this.db, () => {
      const event = this.getById(id);
      if (new Date(event.startsAt) > this.now()) {
        for (const booking of this.bookings.listConfirmedForEvent(id)) {
          this.wallet.refund(booking.userId, toCents(booking.totalPrice), `Event cancelled: ${event.name}`, booking.id);
        }
      }
      this.events.delete(id);
    });
  }

  private assertInFuture(startsAt: string): void {
    if (new Date(startsAt) <= this.now()) {
      throw new ValidationError('startsAt: event must be scheduled in the future');
    }
  }

  private assertCodeAvailable(code: string, exceptEventId?: number): void {
    const existing = this.events.findByCode(code);
    if (existing && existing.id !== exceptEventId) {
      throw new ConflictError(`Event code "${code}" already exists`);
    }
  }
}
