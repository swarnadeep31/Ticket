import { inTransaction, type Database } from '../db/database.js';
import { ConflictError, NotFoundError, ValidationError } from '../errors.js';
import { toCents } from '../money.js';
import type { BookingRepository } from '../repositories/bookingRepository.js';
import type { WalletService } from './walletService.js';
import type { Actor } from '../repositories/userRepository.js';
import type { EventWithStats } from '../repositories/eventRepository.js';
import { assertCanManageEvent } from './permissions.js';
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

  /** The creating host (or admin) becomes the event's owner. */
  async create(input: NewEvent, actor: Actor): Promise<Event> {
    this.assertInFuture(input.startsAt);
    await this.assertCodeAvailable(input.code);
    return this.events.create({ ...input, ownerId: actor.id });
  }

  /** A host's own events, past and upcoming, with sales. */
  listHosted(actor: Actor): Promise<EventWithStats[]> {
    return this.events.listWithStats(actor.id);
  }

  listUpcoming(): Promise<Event[]> {
    return this.events.listUpcoming(this.now());
  }

  search(filters: EventFilters): Promise<Event[]> {
    return this.events.searchUpcoming(this.now(), filters);
  }

  async getById(id: number): Promise<Event> {
    const event = await this.events.findById(id);
    if (!event) throw new NotFoundError(`Event ${id} not found`);
    return event;
  }

  async update(id: number, changes: EventChanges, actor: Actor): Promise<Event> {
    assertCanManageEvent(await this.getById(id), actor);
    if (changes.startsAt) this.assertInFuture(changes.startsAt);
    if (changes.code) await this.assertCodeAvailable(changes.code, id);
    return (await this.events.update(id, changes))!;
  }

  /** Deletes an event; if it hasn't started, every ticket holder is refunded in full. */
  delete(id: number, actor: Actor): Promise<void> {
    return inTransaction(this.db, async () => {
      const event = await this.getById(id);
      assertCanManageEvent(event, actor);
      if (new Date(event.startsAt) > this.now()) {
        for (const booking of await this.bookings.listConfirmedForEvent(id)) {
          await this.wallet.refund(booking.userId, toCents(booking.totalPrice), `Event cancelled: ${event.name}`, booking.id);
        }
      }
      await this.events.delete(id);
    });
  }

  private assertInFuture(startsAt: string): void {
    if (new Date(startsAt) <= this.now()) {
      throw new ValidationError('startsAt: event must be scheduled in the future');
    }
  }

  private async assertCodeAvailable(code: string, exceptEventId?: number): Promise<void> {
    const existing = await this.events.findByCode(code);
    if (existing && existing.id !== exceptEventId) {
      throw new ConflictError(`Event code "${code}" already exists`);
    }
  }
}
