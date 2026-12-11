import type { Database } from '../db/database.js';
import { fromCents } from '../money.js';
import type { Event } from './eventRepository.js';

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
}

/** A booking together with a summary of the event it is for. */
export interface BookingWithEvent extends Booking {
  event: Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
}

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price_cents: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: Event['category'];
  event_starts_at: string;
}

const toBooking = (row: BookingRow): BookingWithEvent => ({
  id: row.id,
  userId: row.user_id,
  eventId: row.event_id,
  tickets: row.tickets,
  totalPrice: fromCents(row.total_price_cents),
  status: row.status,
  bookedAt: row.booked_at,
  cancelledAt: row.cancelled_at,
  event: {
    id: row.event_id,
    code: row.event_code,
    name: row.event_name,
    venue: row.event_venue,
    category: row.event_category,
    startsAt: row.event_starts_at,
  },
});

const SELECT_WITH_EVENT = `
  SELECT b.*, e.code AS event_code, e.name AS event_name, e.venue AS event_venue,
         e.category AS event_category, e.starts_at AS event_starts_at
  FROM bookings b JOIN events e ON e.id = b.event_id`;

/** Persistence for ticket bookings. */
export class BookingRepository {
  constructor(private readonly db: Database) {}

  create(input: {
    userId: number;
    eventId: number;
    tickets: number;
    totalPriceCents: number;
    bookedAt: string;
  }): BookingWithEvent {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price_cents, booked_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(input.userId, input.eventId, input.tickets, input.totalPriceCents, input.bookedAt);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): BookingWithEvent | undefined {
    const row = this.db.prepare(`${SELECT_WITH_EVENT} WHERE b.id = ?`).get(id) as
      | BookingRow
      | undefined;
    return row && toBooking(row);
  }

  listByUser(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(`${SELECT_WITH_EVENT} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`)
      .all(userId) as unknown as BookingRow[];
    return rows.map(toBooking);
  }

  /** Marks a confirmed booking cancelled. Returns false if it was not confirmed. */
  markCancelled(id: number, cancelledAt: string): boolean {
    const result = this.db
      .prepare(
        `UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ? AND status = 'confirmed'`,
      )
      .run(cancelledAt, id);
    return Number(result.changes) > 0;
  }
}
