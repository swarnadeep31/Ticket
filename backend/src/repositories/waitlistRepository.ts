import { COLLECTIONS, type Database } from '../db/database.js';
import type { Event, EventRepository } from './eventRepository.js';

export type WaitlistStatus = 'waiting' | 'offered' | 'claimed' | 'expired' | 'left';

export interface WaitlistEntry {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  status: WaitlistStatus;
  joinedAt: string;
  offeredAt: string | null;
  offerExpiresAt: string | null;
  bookingId: number | null;
}

export interface WaitlistEntryWithEvent extends WaitlistEntry {
  event: Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt' | 'ticketPrice'>;
}

interface EntryDocument {
  _id: number;
  userId: number;
  eventId: number;
  tickets: number;
  status: WaitlistStatus;
  /** True while waiting or offered; backs the one-place-per-event unique index. */
  active: boolean;
  joinedAt: string;
  offeredAt: string | null;
  offerExpiresAt: string | null;
  bookingId: number | null;
}

const toEntry = (doc: EntryDocument): WaitlistEntry => ({
  id: doc._id,
  userId: doc.userId,
  eventId: doc.eventId,
  tickets: doc.tickets,
  status: doc.status,
  joinedAt: doc.joinedAt,
  offeredAt: doc.offeredAt,
  offerExpiresAt: doc.offerExpiresAt,
  bookingId: doc.bookingId,
});

const FIRST_IN_LINE = { joinedAt: 1, _id: 1 } as const;

/** Persistence for event waitlists (the Seat Relay queue). */
export class WaitlistRepository {
  constructor(
    private readonly db: Database,
    private readonly events: EventRepository,
  ) {}

  private get entries() {
    return this.db.collection<EntryDocument>(COLLECTIONS.waitlist);
  }

  async create(input: { userId: number; eventId: number; tickets: number; joinedAt: string }): Promise<WaitlistEntry> {
    const doc: EntryDocument = {
      _id: await this.db.nextId(COLLECTIONS.waitlist),
      ...input,
      status: 'waiting',
      active: true,
      offeredAt: null,
      offerExpiresAt: null,
      bookingId: null,
    };
    await this.entries.insertOne(doc, this.db.options());
    return toEntry(doc);
  }

  async findById(id: number): Promise<WaitlistEntry | undefined> {
    const doc = await this.entries.findOne({ _id: id }, this.db.options());
    return doc ? toEntry(doc) : undefined;
  }

  /** The user's waiting or offered entry for an event, if any. */
  async findActive(userId: number, eventId: number): Promise<WaitlistEntry | undefined> {
    const doc = await this.entries.findOne({ userId, eventId, active: true }, this.db.options());
    return doc ? toEntry(doc) : undefined;
  }

  /** Waiting or offered entries for events that have not started yet, newest first. */
  async listActiveByUser(userId: number, now: Date): Promise<WaitlistEntryWithEvent[]> {
    const docs = await this.entries
      .find({ userId, active: true }, { sort: { joinedAt: -1, _id: -1 }, ...this.db.options() })
      .toArray();
    const events = await this.events.findByIds([...new Set(docs.map((d) => d.eventId))]);
    return docs
      .filter((d) => {
        const event = events.get(d.eventId);
        return event && new Date(event.startsAt) > now;
      })
      .map((d) => {
        const e = events.get(d.eventId)!;
        return {
          ...toEntry(d),
          event: { id: e.id, code: e.code, name: e.name, venue: e.venue, category: e.category, startsAt: e.startsAt, ticketPrice: e.ticketPrice },
        };
      });
  }

  /** 1-based place among the people still waiting for the same event. */
  async position(entry: WaitlistEntry): Promise<number> {
    const ahead = await this.entries.countDocuments(
      {
        eventId: entry.eventId,
        status: 'waiting',
        $or: [{ joinedAt: { $lt: entry.joinedAt } }, { joinedAt: entry.joinedAt, _id: { $lt: entry.id } }],
      },
      this.db.options(),
    );
    return ahead + 1;
  }

  /** The earliest waiting entry whose party fits in `seats`. */
  async nextFitting(eventId: number, seats: number): Promise<WaitlistEntry | undefined> {
    const doc = await this.entries.findOne(
      { eventId, status: 'waiting', tickets: { $lte: seats } },
      { sort: FIRST_IN_LINE, ...this.db.options() },
    );
    return doc ? toEntry(doc) : undefined;
  }

  async listExpiredOffers(now: Date): Promise<WaitlistEntry[]> {
    const docs = await this.entries
      .find({ status: 'offered', offerExpiresAt: { $lte: now.toISOString() } }, { sort: { _id: 1 }, ...this.db.options() })
      .toArray();
    return docs.map(toEntry);
  }

  async markOffered(id: number, offeredAt: string, offerExpiresAt: string): Promise<void> {
    await this.entries.updateOne(
      { _id: id },
      { $set: { status: 'offered', active: true, offeredAt, offerExpiresAt } },
      this.db.options(),
    );
  }

  async setStatus(id: number, status: Exclude<WaitlistStatus, 'offered' | 'waiting'>, bookingId: number | null = null): Promise<void> {
    await this.entries.updateOne(
      { _id: id },
      { $set: { status, active: false, ...(bookingId !== null && { bookingId }) } },
      this.db.options(),
    );
  }
}
