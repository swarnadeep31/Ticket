import { describe, it, expect, afterEach } from 'bun:test';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrations } from '../src/db/migrations.js';
import { openDatabase } from '../src/db/database.js';

/**
 * Builds a database file as an older release left it (only the first
 * `version` migrations applied, foreign keys enforced) and fills it with data.
 */
function legacyDatabase(file: string, version: number): void {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON');
  migrations.slice(0, version).forEach((sql, i) => {
    db.exec(sql);
    db.exec(`PRAGMA user_version = ${i + 1}`);
  });
  db.exec(`INSERT INTO users (name, email, password_hash, role) VALUES ('Ada', 'ada@x.com', 'h', 'admin'), ('Sam', 'sam@x.com', 'h', 'user');
           INSERT INTO events (code, name, venue, category, starts_at, price_cents, seats_available)
             VALUES ('E1', 'Gig', 'Hall', 'concert', '2031-01-01T00:00:00.000Z', 1000, 5);
           INSERT INTO bookings (user_id, event_id, tickets, total_price_cents, booked_at, ticket_code)
             VALUES (2, 1, 2, 2000, '2030-01-01T00:00:00.000Z', 'STB-AAAA-BBBB');
           INSERT INTO waitlist_entries (user_id, event_id, tickets, joined_at) VALUES (2, 1, 1, '2030-01-01T00:00:00.000Z');`);
  db.close();
}

describe('schema migrations on existing data', () => {
  let dir: string | undefined;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it('keeps every booking and waitlist entry when the users table is rebuilt', () => {
    dir = mkdtempSync(join(tmpdir(), 'events-migrate-'));
    const file = join(dir, 'events.db');
    legacyDatabase(file, 5);

    const db = openDatabase(file);
    const count = (table: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;

    expect(count('users')).toBe(2);
    expect(count('bookings')).toBe(1);
    expect(count('waitlist_entries')).toBe(1);
    expect(db.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
    expect(db.prepare('PRAGMA foreign_keys').get()).toEqual({ foreign_keys: 1 });
    db.close();
  });
});
