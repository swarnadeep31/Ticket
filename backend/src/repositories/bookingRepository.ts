import type { Database } from '../db/database.js';
import { fromCents } from '../money.js';
import type { Event } from './eventRepository.js';
import { generateTicketCode } from '../services/ticketCode.js';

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

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price_cents: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
  ticket_code: string;
  checked_in_at: string | null;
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
  ticketCode: row.ticket_code,
  checkedInAt: row.checked_in_at,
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
    const insert = this.db.prepare(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price_cents, booked_at, ticket_code)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    // A collision is astronomically unlikely, but retrying keeps the unique index from ever surfacing as a 500.
    for (let attempt = 1; ; attempt++) {
      try {
        const result = insert.run(
          input.userId,
          input.eventId,
          input.tickets,
          input.totalPriceCents,
          input.bookedAt,
          generateTicketCode(),
        );
        return this.findById(Number(result.lastInsertRowid))!;
      } catch (err) {
        const duplicateCode = String((err as Error).message).includes('bookings.ticket_code');
        if (!duplicateCode || attempt >= 5) throw err;
      }
    }
  }

  findById(id: number): BookingWithEvent | undefined {
    const row = this.db.prepare(`${SELECT_WITH_EVENT} WHERE b.id = ?`).get(id) as
      | BookingRow
      | undefined;
    return row && toBooking(row);
  }

  findByTicketCode(code: string): BookingWithEvent | undefined {
    const row = this.db.prepare(`${SELECT_WITH_EVENT} WHERE b.ticket_code = ?`).get(code) as
      | BookingRow
      | undefined;
    return row && toBooking(row);
  }

  listConfirmedForEvent(eventId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(`${SELECT_WITH_EVENT} WHERE b.event_id = ? AND b.status = 'confirmed' ORDER BY b.id`)
      .all(eventId) as unknown as BookingRow[];
    return rows.map(toBooking);
  }

  markCheckedIn(id: number, checkedInAt: string): void {
    this.db.prepare('UPDATE bookings SET checked_in_at = ? WHERE id = ?').run(checkedInAt, id);
  }

  /** Confirmed bookings and tickets for an event, and how many have been admitted. */
  attendance(eventId: number): Attendance {
    const row = this.db
      .prepare(
        `SELECT COUNT(*) AS bookings,
                COUNT(checked_in_at) AS checked_in_bookings,
                COALESCE(SUM(tickets), 0) AS tickets_booked,
                COALESCE(SUM(CASE WHEN checked_in_at IS NOT NULL THEN tickets END), 0) AS tickets_checked_in
         FROM bookings WHERE event_id = ? AND status = 'confirmed'`,
      )
      .get(eventId) as Record<string, number>;
    return {
      eventId,
      bookings: row.bookings,
      checkedInBookings: row.checked_in_bookings,
      ticketsBooked: row.tickets_booked,
      ticketsCheckedIn: row.tickets_checked_in,
    };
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
