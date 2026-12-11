import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { migrations } from './migrations.js';

export type Database = DatabaseSync;

/**
 * Opens (or creates) the SQLite database at `filename` and brings the schema
 * up to date. Pass ':memory:' for throw-away databases in tests.
 */
export function openDatabase(filename: string): Database {
  if (filename !== ':memory:') {
    mkdirSync(dirname(filename), { recursive: true });
  }
  const db = new DatabaseSync(filename);
  if (filename !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  // Migrate with foreign keys explicitly off (node:sqlite enables them by default) so
  // table rebuilds don't cascade deletes, then enforce them for everything else.
  db.exec('PRAGMA foreign_keys = OFF;');
  migrate(db);
  const violations = db.prepare('PRAGMA foreign_key_check').all();
  if (violations.length > 0) {
    throw new Error(`Migration left ${violations.length} foreign key violation(s)`);
  }
  db.exec('PRAGMA foreign_keys = ON;');
  return db;
}

function migrate(db: Database): void {
  const current = (db.prepare('PRAGMA user_version').get() as { user_version: number })
    .user_version;
  migrations.slice(current).forEach((sql, index) => {
    db.exec('BEGIN');
    try {
      db.exec(sql);
      db.exec(`PRAGMA user_version = ${current + index + 1}`);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  });
}

const transactionDepth = new WeakMap<Database, number>();

/**
 * Runs `work` inside a transaction, rolling back if it throws. Re-entrant:
 * a call made while a transaction is already open simply joins it, so
 * services can compose each other's transactional operations.
 */
export function inTransaction<T>(db: Database, work: () => T): T {
  const depth = transactionDepth.get(db) ?? 0;
  if (depth > 0) {
    transactionDepth.set(db, depth + 1);
    try {
      return work();
    } finally {
      transactionDepth.set(db, depth);
    }
  }

  db.exec('BEGIN IMMEDIATE');
  transactionDepth.set(db, 1);
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  } finally {
    transactionDepth.set(db, 0);
  }
}
