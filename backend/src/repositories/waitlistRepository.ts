import type { Database } from '../db/database.js';
import type { Event } from './eventRepository.js';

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

interface EntryRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  status: WaitlistStatus;
  joined_at: string;
  offered_at: string | null;
  offer_expires_at: string | null;
  booking_id: number | null;
}

interface EntryWithEventRow extends EntryRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: Event['category'];
  event_starts_at: string;
  event_price_cents: number;
}

const toEntry = (row: EntryRow): WaitlistEntry => ({
  id: row.id,
  userId: row.user_id,
  eventId: row.event_id,
  tickets: row.tickets,
  status: row.status,
  joinedAt: row.joined_at,
  offeredAt: row.offered_at,
  offerExpiresAt: row.offer_expires_at,
  bookingId: row.booking_id,
});

/** Persistence for event waitlists (the Seat Relay queue). */
export class WaitlistRepository {
  constructor(private readonly db: Database) {}

  create(input: { userId: number; eventId: number; tickets: number; joinedAt: string }): WaitlistEntry {
    const result = this.db
      .prepare('INSERT INTO waitlist_entries (user_id, event_id, tickets, joined_at) VALUES (?, ?, ?, ?)')
      .run(input.userId, input.eventId, input.tickets, input.joinedAt);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): WaitlistEntry | undefined {
    const row = this.db.prepare('SELECT * FROM waitlist_entries WHERE id = ?').get(id) as EntryRow | undefined;
    return row && toEntry(row);
  }

  /** The user's waiting or offered entry for an event, if any. */
  findActive(userId: number, eventId: number): WaitlistEntry | undefined {
    const row = this.db
      .prepare(
        `SELECT * FROM waitlist_entries
         WHERE user_id = ? AND event_id = ? AND status IN ('waiting', 'offered')`,
      )
      .get(userId, eventId) as EntryRow | undefined;
    return row && toEntry(row);
  }

  /** Waiting or offered entries for events that have not started yet, newest first. */
  listActiveByUser(userId: number, now: Date): WaitlistEntryWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT w.*, e.code AS event_code, e.name AS event_name, e.venue AS event_venue,
                e.category AS event_category, e.starts_at AS event_starts_at, e.price_cents AS event_price_cents
         FROM waitlist_entries w JOIN events e ON e.id = w.event_id
         WHERE w.user_id = ? AND w.status IN ('waiting', 'offered') AND e.starts_at > ?
         ORDER BY w.joined_at DESC, w.id DESC`,
      )
      .all(userId, now.toISOString()) as unknown as EntryWithEventRow[];
    return rows.map((row) => ({
      ...toEntry(row),
      event: {
        id: row.event_id,
        code: row.event_code,
        name: row.event_name,
        venue: row.event_venue,
        category: row.event_category,
        startsAt: row.event_starts_at,
        ticketPrice: row.event_price_cents / 100,
      },
    }));
  }

  /** 1-based place among the people still waiting for the same event. */
  position(entry: WaitlistEntry): number {
    const { ahead } = this.db
      .prepare(
        `SELECT COUNT(*) AS ahead FROM waitlist_entries
         WHERE event_id = ? AND status = 'waiting'
           AND (joined_at < ? OR (joined_at = ? AND id < ?))`,
      )
      .get(entry.eventId, entry.joinedAt, entry.joinedAt, entry.id) as { ahead: number };
    return ahead + 1;
  }

  /** The earliest waiting entry whose party fits in `seats`. */
  nextFitting(eventId: number, seats: number): WaitlistEntry | undefined {
    const row = this.db
      .prepare(
        `SELECT * FROM waitlist_entries
         WHERE event_id = ? AND status = 'waiting' AND tickets <= ?
         ORDER BY joined_at, id LIMIT 1`,
      )
      .get(eventId, seats) as EntryRow | undefined;
    return row && toEntry(row);
  }

  listExpiredOffers(now: Date): WaitlistEntry[] {
    const rows = this.db
      .prepare(`SELECT * FROM waitlist_entries WHERE status = 'offered' AND offer_expires_at <= ? ORDER BY id`)
      .all(now.toISOString()) as unknown as EntryRow[];
    return rows.map(toEntry);
  }

  markOffered(id: number, offeredAt: string, offerExpiresAt: string): void {
    this.db
      .prepare(`UPDATE waitlist_entries SET status = 'offered', offered_at = ?, offer_expires_at = ? WHERE id = ?`)
      .run(offeredAt, offerExpiresAt, id);
  }

  setStatus(id: number, status: Exclude<WaitlistStatus, 'offered'>, bookingId: number | null = null): void {
    this.db
      .prepare('UPDATE waitlist_entries SET status = ?, booking_id = COALESCE(?, booking_id) WHERE id = ?')
      .run(status, bookingId, id);
  }
}
