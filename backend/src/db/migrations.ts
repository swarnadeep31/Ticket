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
];
