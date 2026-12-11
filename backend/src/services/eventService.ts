import { ConflictError, NotFoundError, ValidationError } from '../errors.js';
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
    private readonly events: EventRepository,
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

  delete(id: number): void {
    if (!this.events.delete(id)) throw new NotFoundError(`Event ${id} not found`);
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
