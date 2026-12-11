import type { Database } from '../db/database.js';
import { fromCents, toCents } from '../money.js';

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
}

export type NewEvent = Omit<Event, 'id'>;
export type EventChanges = Partial<Omit<Event, 'id' | 'seatsAvailable'>>;

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  starts_at: string;
  price_cents: number;
  seats_available: number;
}

const toEvent = (row: EventRow): Event => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  startsAt: row.starts_at,
  ticketPrice: fromCents(row.price_cents),
  seatsAvailable: row.seats_available,
});

/** Maps API field names to their columns (and value conversions) for updates. */
const COLUMNS: Record<keyof EventChanges, [column: string, convert: (v: never) => unknown]> = {
  code: ['code', (v: string) => v],
  name: ['name', (v: string) => v],
  venue: ['venue', (v: string) => v],
  category: ['category', (v: string) => v],
  startsAt: ['starts_at', (v: string) => v],
  ticketPrice: ['price_cents', (v: number) => toCents(v)],
};

/** Persistence for events. */
export class EventRepository {
  constructor(private readonly db: Database) {}

  create(input: NewEvent): Event {
    const result = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, starts_at, price_cents, seats_available)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.code,
        input.name,
        input.venue,
        input.category,
        input.startsAt,
        toCents(input.ticketPrice),
        input.seatsAvailable,
      );
    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as
      | EventRow
      | undefined;
    return row && toEvent(row);
  }

  /** Comparison is case-insensitive thanks to the column's NOCASE collation. */
  findByCode(code: string): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as
      | EventRow
      | undefined;
    return row && toEvent(row);
  }

  listUpcoming(now: Date): Event[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at, id')
      .all(now.toISOString()) as unknown as EventRow[];
    return rows.map(toEvent);
  }

  update(id: number, changes: EventChanges): Event | undefined {
    const entries = Object.entries(changes).filter(([, v]) => v !== undefined) as [
      keyof EventChanges,
      never,
    ][];
    if (entries.length > 0) {
      const assignments = entries.map(([key]) => `${COLUMNS[key][0]} = ?`).join(', ');
      const values = entries.map(([key, value]) => COLUMNS[key][1](value)) as (string | number)[];
      this.db.prepare(`UPDATE events SET ${assignments} WHERE id = ?`).run(...values, id);
    }
    return this.findById(id);
  }

  delete(id: number): boolean {
    return Number(this.db.prepare('DELETE FROM events WHERE id = ?').run(id).changes) > 0;
  }
}
