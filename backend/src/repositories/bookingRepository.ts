import { COLLECTIONS, type Database } from '../db/database.js';
import { fromCents } from '../money.js';
import type { Event, EventRepository } from './eventRepository.js';
import { generateTicketCode } from '../services/ticketCode.js';
import type { Filter } from 'mongodb';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  /** Shown on the digital ticket and scanned at the door. */
  ticketCode: string;
  checkedInAt: string | null;
}

export interface Attendance {
  eventId: number;
  bookings: number;
  checkedInBookings: number;
  ticketsBooked: number;
  ticketsCheckedIn: number;
}

/** A booking together with a summary of the event it is for. */
export interface BookingWithEvent extends Booking {
  event: Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
}

export interface BookingDocument {
  _id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPriceCents: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  ticketCode: string;
  checkedInAt: string | null;
}

const toBooking = (doc: BookingDocument, event: Event): BookingWithEvent => ({
  id: doc._id,
  userId: doc.userId,
  eventId: doc.eventId,
  tickets: doc.tickets,
  totalPrice: fromCents(doc.totalPriceCents),
  status: doc.status,
  bookedAt: doc.bookedAt,
  cancelledAt: doc.cancelledAt,
  ticketCode: doc.ticketCode,
  checkedInAt: doc.checkedInAt,
  event: {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt,
  },
});

const NEWEST_FIRST = { bookedAt: -1, _id: -1 } as const;

/** Persistence for ticket bookings. */
export class BookingRepository {
  constructor(
    private readonly db: Database,
    private readonly events: EventRepository,
  ) {}

  private get bookings() {
    return this.db.collection<BookingDocument>(COLLECTIONS.bookings);
  }

  async create(input: {
    userId: number;
    eventId: number;
    tickets: number;
    totalPriceCents: number;
    bookedAt: string;
  }): Promise<BookingWithEvent> {
    const doc: BookingDocument = {
      _id: await this.db.nextId(COLLECTIONS.bookings),
      userId: input.userId,
      eventId: input.eventId,
      tickets: input.tickets,
      totalPriceCents: input.totalPriceCents,
      status: 'confirmed',
      bookedAt: input.bookedAt,
      cancelledAt: null,
      ticketCode: await this.unusedTicketCode(),
      checkedInAt: null,
    };
    await this.bookings.insertOne(doc, this.db.options());
    return (await this.findById(doc._id))!;
  }

  /**
   * A collision is astronomically unlikely, but checking first keeps the unique
   * index from ever failing a booking (which would abort its transaction).
   */
  private async unusedTicketCode(): Promise<string> {
    for (;;) {
      const code = generateTicketCode();
      if (!(await this.bookings.findOne({ ticketCode: code }, { projection: { _id: 1 }, ...this.db.options() }))) {
        return code;
      }
    }
  }

  async findById(id: number): Promise<BookingWithEvent | undefined> {
    return (await this.findWithEvents({ _id: id }))[0];
  }

  async findByTicketCode(code: string): Promise<BookingWithEvent | undefined> {
    return (await this.findWithEvents({ ticketCode: code }))[0];
  }

  listConfirmedForEvent(eventId: number): Promise<BookingWithEvent[]> {
    return this.findWithEvents({ eventId, status: 'confirmed' }, { _id: 1 });
  }

  listByUser(userId: number): Promise<BookingWithEvent[]> {
    return this.findWithEvents({ userId }, NEWEST_FIRST);
  }

  /** Raw documents, newest first, for the admin panel. */
  listRecentDocuments(limit: number): Promise<BookingDocument[]> {
    return this.bookings.find({}, { sort: NEWEST_FIRST, limit, ...this.db.options() }).toArray();
  }

  async markCheckedIn(id: number, checkedInAt: string): Promise<void> {
    await this.bookings.updateOne({ _id: id }, { $set: { checkedInAt } }, this.db.options());
  }

  /** Marks a confirmed booking cancelled. Returns false if it was not confirmed. */
  async markCancelled(id: number, cancelledAt: string): Promise<boolean> {
    const result = await this.bookings.updateOne(
      { _id: id, status: 'confirmed' },
      { $set: { status: 'cancelled', cancelledAt } },
      this.db.options(),
    );
    return result.modifiedCount > 0;
  }

  /** Confirmed bookings and tickets for an event, and how many have been admitted. */
  async attendance(eventId: number): Promise<Attendance> {
    const confirmed = await this.bookings.find({ eventId, status: 'confirmed' }, this.db.options()).toArray();
    const admitted = confirmed.filter((b) => b.checkedInAt !== null);
    const tickets = (list: BookingDocument[]) => list.reduce((sum, b) => sum + b.tickets, 0);
    return {
      eventId,
      bookings: confirmed.length,
      checkedInBookings: admitted.length,
      ticketsBooked: tickets(confirmed),
      ticketsCheckedIn: tickets(admitted),
    };
  }

  /** Booking totals across the site, for the admin overview. */
  async totals(): Promise<{ confirmed: number; cancelled: number; tickets: number; revenueCents: number }> {
    const [row] = await this.bookings
      .aggregate<{ confirmed: number; cancelled: number; tickets: number; revenueCents: number }>(
        [
          {
            $group: {
              _id: null,
              confirmed: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } },
              cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
              tickets: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$tickets', 0] } },
              revenueCents: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$totalPriceCents', 0] } },
            },
          },
        ],
        this.db.options(),
      )
      .toArray();
    return row ?? { confirmed: 0, cancelled: 0, tickets: 0, revenueCents: 0 };
  }

  /** Confirmed bookings per user, for the admin user list. */
  async confirmedCountByUser(): Promise<Map<number, number>> {
    const rows = await this.bookings
      .aggregate<{ _id: number; n: number }>(
        [{ $match: { status: 'confirmed' } }, { $group: { _id: '$userId', n: { $sum: 1 } } }],
        this.db.options(),
      )
      .toArray();
    return new Map(rows.map((r) => [r._id, r.n]));
  }

  private async findWithEvents(
    filter: Filter<BookingDocument>,
    sort: Record<string, 1 | -1> = { _id: 1 },
  ): Promise<BookingWithEvent[]> {
    const docs = await this.bookings.find(filter, { sort, ...this.db.options() }).toArray();
    const events = await this.events.findByIds([...new Set(docs.map((d) => d.eventId))]);
    return docs.filter((d) => events.has(d.eventId)).map((d) => toBooking(d, events.get(d.eventId)!));
  }
}
