import { COLLECTIONS, type Database } from '../db/database.js';
import { fromCents, toCents } from '../money.js';
import type { Filter } from 'mongodb';

export const EVENT_CATEGORIES = [
  'concert',
  'conference',
  'sports',
  'theatre',
  'comedy',
  'festival',
  'other',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface Event {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** ISO-8601 UTC timestamp. */
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
  /** The host who created it; null if their account was removed. */
  ownerId: number | null;
}

/** An event with its sales, for host and admin dashboards. */
export interface EventWithStats extends Event {
  ticketsSold: number;
  revenue: number;
  ticketsCheckedIn: number;
  ownerName: string | null;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: EventCategory;
  /** Inclusive ISO lower bound for `startsAt`. */
  from?: string;
  /** Inclusive ISO upper bound for `startsAt`. */
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

export type NewEvent = Omit<Event, 'id' | 'ownerId'> & { ownerId?: number | null };
export type EventChanges = Partial<Omit<Event, 'id' | 'seatsAvailable' | 'ownerId'>>;

interface EventDocument {
  _id: number;
  code: string;
  /** Lower-cased code with a unique index, so codes are unique regardless of case. */
  codeLower: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** ISO strings sort chronologically, so they compare correctly in queries. */
  startsAt: string;
  priceCents: number;
  seatsAvailable: number;
  ownerId: number | null;
  createdAt: string;
}

const toEvent = (doc: EventDocument): Event => ({
  id: doc._id,
  code: doc.code,
  name: doc.name,
  venue: doc.venue,
  category: doc.category,
  startsAt: doc.startsAt,
  ticketPrice: fromCents(doc.priceCents),
  seatsAvailable: doc.seatsAvailable,
  ownerId: doc.ownerId,
});

/** Escapes regex metacharacters so search text is matched literally. */
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const contains = (text: string) => ({ $regex: escapeRegex(text), $options: 'i' });

const CHRONOLOGICAL = { startsAt: 1, _id: 1 } as const;

/** Persistence for events. */
export class EventRepository {
  constructor(private readonly db: Database) {}

  private get events() {
    return this.db.collection<EventDocument>(COLLECTIONS.events);
  }

  async create(input: NewEvent): Promise<Event> {
    const doc: EventDocument = {
      _id: await this.db.nextId(COLLECTIONS.events),
      code: input.code,
      codeLower: input.code.toLowerCase(),
      name: input.name,
      venue: input.venue,
      category: input.category,
      startsAt: input.startsAt,
      priceCents: toCents(input.ticketPrice),
      seatsAvailable: input.seatsAvailable,
      ownerId: input.ownerId ?? null,
      createdAt: new Date().toISOString(),
    };
    await this.events.insertOne(doc, this.db.options());
    return toEvent(doc);
  }

  async findById(id: number): Promise<Event | undefined> {
    const doc = await this.events.findOne({ _id: id }, this.db.options());
    return doc ? toEvent(doc) : undefined;
  }

  /** Case-insensitive. */
  async findByCode(code: string): Promise<Event | undefined> {
    const doc = await this.events.findOne({ codeLower: code.toLowerCase() }, this.db.options());
    return doc ? toEvent(doc) : undefined;
  }

  async findByIds(ids: number[]): Promise<Map<number, Event>> {
    const docs = await this.events.find({ _id: { $in: ids } }, this.db.options()).toArray();
    return new Map(docs.map((d) => [d._id, toEvent(d)]));
  }

  /**
   * Events (past and upcoming) with ticket sales from confirmed bookings,
   * optionally limited to one host's events, in date order.
   */
  async listWithStats(ownerId?: number): Promise<EventWithStats[]> {
    const options = this.db.options();
    const docs = await this.events
      .find(ownerId === undefined ? {} : { ownerId }, { sort: CHRONOLOGICAL, ...options })
      .toArray();
    const ids = docs.map((d) => d._id);
    const ownerIds = [...new Set(docs.map((d) => d.ownerId).filter((id): id is number => id !== null))];

    const sales = await this.db
        .collection(COLLECTIONS.bookings)
        .aggregate<{ _id: number; tickets: number; revenueCents: number; checkedIn: number }>(
          [
            { $match: { eventId: { $in: ids }, status: 'confirmed' } },
            {
              $group: {
                _id: '$eventId',
                tickets: { $sum: '$tickets' },
                revenueCents: { $sum: '$totalPriceCents' },
                checkedIn: { $sum: { $cond: [{ $ne: ['$checkedInAt', null] }, '$tickets', 0] } },
              },
            },
          ],
          options,
        )
        .toArray();
    const owners = await this.db
      .collection<{ _id: number; name: string }>(COLLECTIONS.users)
      .find({ _id: { $in: ownerIds } }, { projection: { name: 1 }, ...options })
      .toArray();
    const salesByEvent = new Map(sales.map((s) => [s._id, s]));
    const ownerNames = new Map(owners.map((o) => [o._id, o.name]));

    return docs.map((doc) => {
      const s = salesByEvent.get(doc._id);
      return {
        ...toEvent(doc),
        ownerName: doc.ownerId === null ? null : (ownerNames.get(doc.ownerId) ?? null),
        ticketsSold: s?.tickets ?? 0,
        revenue: fromCents(s?.revenueCents ?? 0),
        ticketsCheckedIn: s?.checkedIn ?? 0,
      };
    });
  }

  listUpcoming(now: Date): Promise<Event[]> {
    return this.searchUpcoming(now, {});
  }

  /** Upcoming events matching every supplied filter, soonest first. */
  async searchUpcoming(now: Date, filters: EventFilters): Promise<Event[]> {
    const startsAt: Record<string, string> = { $gt: now.toISOString() };
    if (filters.from) startsAt.$gte = filters.from;
    if (filters.to) startsAt.$lte = filters.to;
    const query: Filter<EventDocument> = { startsAt };
    if (filters.name) query.name = contains(filters.name);
    if (filters.venue) query.venue = contains(filters.venue);
    if (filters.category) query.category = filters.category;
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      query.priceCents = {
        ...(filters.minPrice !== undefined && { $gte: toCents(filters.minPrice) }),
        ...(filters.maxPrice !== undefined && { $lte: toCents(filters.maxPrice) }),
      };
    }
    const docs = await this.events.find(query, { sort: CHRONOLOGICAL, ...this.db.options() }).toArray();
    return docs.map(toEvent);
  }

  async update(id: number, changes: EventChanges): Promise<Event | undefined> {
    const set: Partial<EventDocument> = {};
    if (changes.code !== undefined) Object.assign(set, { code: changes.code, codeLower: changes.code.toLowerCase() });
    if (changes.name !== undefined) set.name = changes.name;
    if (changes.venue !== undefined) set.venue = changes.venue;
    if (changes.category !== undefined) set.category = changes.category;
    if (changes.startsAt !== undefined) set.startsAt = changes.startsAt;
    if (changes.ticketPrice !== undefined) set.priceCents = toCents(changes.ticketPrice);
    if (Object.keys(set).length > 0) await this.events.updateOne({ _id: id }, { $set: set }, this.db.options());
    return this.findById(id);
  }

  /**
   * Atomically changes the seat count by `delta` (negative to take seats).
   * Returns false, changing nothing, if that would make seats negative.
   */
  async adjustSeats(id: number, delta: number): Promise<boolean> {
    const result = await this.events.updateOne(
      { _id: id, seatsAvailable: { $gte: -delta } },
      { $inc: { seatsAvailable: delta } },
      this.db.options(),
    );
    return result.modifiedCount > 0;
  }

  /** Deletes an event with its bookings and waitlist. Call inside a transaction. */
  async delete(id: number): Promise<boolean> {
    const options = this.db.options();
    const bookingIds = await this.db
      .collection<{ _id: number }>(COLLECTIONS.bookings)
      .find({ eventId: id }, { projection: { _id: 1 }, ...options })
      .map((b) => b._id)
      .toArray();
    await this.db.collection(COLLECTIONS.bookings).deleteMany({ eventId: id }, options);
    await this.db.collection(COLLECTIONS.waitlist).deleteMany({ eventId: id }, options);
    // Wallet history keeps its description; only the link to the deleted booking goes.
    await this.db
      .collection(COLLECTIONS.wallet)
      .updateMany({ bookingId: { $in: bookingIds } }, { $set: { bookingId: null } }, options);
    return (await this.events.deleteOne({ _id: id }, options)).deletedCount > 0;
  }

  async counts(now: Date): Promise<{ total: number; upcoming: number }> {
    const options = this.db.options();
    const total = await this.events.countDocuments({}, options);
    const upcoming = await this.events.countDocuments({ startsAt: { $gt: now.toISOString() } }, options);
    return { total, upcoming };
  }
}
