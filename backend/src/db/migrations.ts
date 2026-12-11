/**
 * Ordered schema migrations. The index of each entry (plus one) becomes the
 * database's `user_version` once applied. Never edit an applied migration;
 * append a new one instead.
 */
export const migrations: string[] = [
  `CREATE TABLE users (
     id            INTEGER PRIMARY KEY AUTOINCREMENT,
     name          TEXT NOT NULL,
     email         TEXT NOT NULL UNIQUE,
     password_hash TEXT NOT NULL,
     role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
     created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
   );`,
  `CREATE TABLE events (
     id                INTEGER PRIMARY KEY AUTOINCREMENT,
     code              TEXT NOT NULL UNIQUE COLLATE NOCASE,
     name              TEXT NOT NULL,
     venue             TEXT NOT NULL,
     category          TEXT NOT NULL,
     starts_at         TEXT NOT NULL,
     price_cents       INTEGER NOT NULL CHECK (price_cents >= 0),
     seats_available   INTEGER NOT NULL CHECK (seats_available >= 0),
     created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
   );
   CREATE INDEX idx_events_starts_at ON events (starts_at);`,
  `CREATE TABLE bookings (
     id                INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id           INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     event_id          INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
     tickets           INTEGER NOT NULL CHECK (tickets >= 1),
     total_price_cents INTEGER NOT NULL CHECK (total_price_cents >= 0),
     status            TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
     booked_at         TEXT NOT NULL,
     cancelled_at      TEXT
   );
   CREATE INDEX idx_bookings_user ON bookings (user_id, booked_at);
   CREATE INDEX idx_bookings_event ON bookings (event_id);`,
  `CREATE TABLE waitlist_entries (
     id               INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id          INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     event_id         INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
     tickets          INTEGER NOT NULL CHECK (tickets >= 1),
     status           TEXT NOT NULL DEFAULT 'waiting'
                      CHECK (status IN ('waiting', 'offered', 'claimed', 'expired', 'left')),
     joined_at        TEXT NOT NULL,
     offered_at       TEXT,
     offer_expires_at TEXT,
     booking_id       INTEGER REFERENCES bookings (id) ON DELETE SET NULL
   );
   -- A user can hold at most one active place in each event's line.
   CREATE UNIQUE INDEX idx_waitlist_active ON waitlist_entries (user_id, event_id)
     WHERE status IN ('waiting', 'offered');
   CREATE INDEX idx_waitlist_queue ON waitlist_entries (event_id, status, joined_at);`,
  `ALTER TABLE bookings ADD COLUMN ticket_code TEXT;
   ALTER TABLE bookings ADD COLUMN checked_in_at TEXT;
   -- Backfill existing bookings; hex digits 0/1 are swapped for Z/Y to stay in the code alphabet.
   UPDATE bookings SET ticket_code = 'STB-'
     || replace(replace(hex(randomblob(2)), '0', 'Z'), '1', 'Y') || '-'
     || replace(replace(hex(randomblob(2)), '0', 'Z'), '1', 'Y');
   CREATE UNIQUE INDEX idx_bookings_ticket_code ON bookings (ticket_code);`,
  `ALTER TABLE users ADD COLUMN wallet_balance_cents INTEGER NOT NULL DEFAULT 0 CHECK (wallet_balance_cents >= 0);
   CREATE TABLE wallet_transactions (
     id                  INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id             INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     type                TEXT NOT NULL CHECK (type IN ('top_up', 'purchase', 'refund')),
     amount_cents        INTEGER NOT NULL,
     balance_after_cents INTEGER NOT NULL,
     description         TEXT NOT NULL,
     booking_id          INTEGER REFERENCES bookings (id) ON DELETE SET NULL,
     created_at          TEXT NOT NULL
   );
   CREATE INDEX idx_wallet_transactions_user ON wallet_transactions (user_id, id);`,
  // SQLite cannot alter a CHECK constraint, so users is rebuilt to allow the 'owner' role.
  // Migrations run before foreign keys are enabled, so dropping the old table cascades nothing.
  `CREATE TABLE users_new (
     id                   INTEGER PRIMARY KEY AUTOINCREMENT,
     name                 TEXT NOT NULL,
     email                TEXT NOT NULL UNIQUE,
     password_hash        TEXT NOT NULL,
     role                 TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'owner', 'admin')),
     created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
     wallet_balance_cents INTEGER NOT NULL DEFAULT 0 CHECK (wallet_balance_cents >= 0)
   );
   INSERT INTO users_new (id, name, email, password_hash, role, created_at, wallet_balance_cents)
     SELECT id, name, email, password_hash, role, created_at, wallet_balance_cents FROM users;
   DROP TABLE users;
   ALTER TABLE users_new RENAME TO users;
   ALTER TABLE events ADD COLUMN owner_id INTEGER REFERENCES users (id) ON DELETE SET NULL;
   CREATE INDEX idx_events_owner ON events (owner_id, starts_at);`,
  `ALTER TABLE users ADD COLUMN liked_categories TEXT NOT NULL DEFAULT '[]';
   ALTER TABLE users ADD COLUMN disliked_categories TEXT NOT NULL DEFAULT '[]';`,
];
