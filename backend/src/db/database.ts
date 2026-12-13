import { AsyncLocalStorage } from 'node:async_hooks';
import { MongoClient, type ClientSession, type Collection, type Db, type Document } from 'mongodb';

/** The collections the app stores data in. */
export const COLLECTIONS = {
  users: 'users',
  events: 'events',
  bookings: 'bookings',
  waitlist: 'waitlist_entries',
  wallet: 'wallet_transactions',
  counters: 'counters',
} as const;

const transactionSession = new AsyncLocalStorage<ClientSession>();

/**
 * A connected MongoDB database. Repositories go through `collection()` and
 * spread `options()` into every call, so whatever runs inside
 * `inTransaction` automatically joins that transaction's session.
 */
export class Database {
  constructor(
    readonly client: MongoClient,
    readonly db: Db,
  ) {}

  collection<T extends Document>(name: string): Collection<T> {
    return this.db.collection<T>(name);
  }

  /** `{ session }` while inside a transaction, otherwise `{}`. */
  options(): { session?: ClientSession } {
    const session = transactionSession.getStore();
    return session ? { session } : {};
  }

  /**
   * Next value of a named sequence. IDs stay small integers, so the API
   * (and every client of it) is unchanged from the SQL version.
   */
  async nextId(sequence: string): Promise<number> {
    const counter = await this.collection<{ _id: string; seq: number }>(COLLECTIONS.counters).findOneAndUpdate(
      { _id: sequence },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: 'after', ...this.options() },
    );
    return counter!.seq;
  }

  async close(): Promise<void> {
    await this.client.close();
  }
}

/** Connects, then creates the indexes that enforce uniqueness and keep queries fast. */
export async function connectDatabase(uri: string, dbName: string): Promise<Database> {
  return openDatabase(await MongoClient.connect(uri), dbName);
}

/** Uses a database on an existing connection (tests share one connection across many databases). */
export async function openDatabase(client: MongoClient, dbName: string): Promise<Database> {
  const database = new Database(client, client.db(dbName));
  await ensureIndexes(database.db);
  return database;
}

async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection(COLLECTIONS.users).createIndex({ email: 1 }, { unique: true }),
    db
      .collection(COLLECTIONS.users)
      .createIndex({ googleId: 1 }, { unique: true, partialFilterExpression: { googleId: { $type: 'string' } } }),
    // Event codes are unique regardless of case.
    db.collection(COLLECTIONS.events).createIndex({ codeLower: 1 }, { unique: true }),
    db.collection(COLLECTIONS.events).createIndex({ startsAt: 1 }),
    db.collection(COLLECTIONS.events).createIndex({ ownerId: 1, startsAt: 1 }),
    db.collection(COLLECTIONS.bookings).createIndex({ ticketCode: 1 }, { unique: true }),
    db.collection(COLLECTIONS.bookings).createIndex({ userId: 1, bookedAt: -1 }),
    db.collection(COLLECTIONS.bookings).createIndex({ eventId: 1, status: 1 }),
    // One active place in line per user per event.
    db
      .collection(COLLECTIONS.waitlist)
      .createIndex({ userId: 1, eventId: 1 }, { unique: true, partialFilterExpression: { active: true } }),
    db.collection(COLLECTIONS.waitlist).createIndex({ eventId: 1, status: 1, joinedAt: 1 }),
    db.collection(COLLECTIONS.waitlist).createIndex({ status: 1, offerExpiresAt: 1 }),
    db.collection(COLLECTIONS.wallet).createIndex({ userId: 1, _id: -1 }),
  ]);
}

/**
 * Runs `work` in a multi-document transaction (MongoDB replica set needed,
 * which Atlas always is). Re-entrant: calls made while a transaction is
 * already open simply join it, so services can compose each other.
 * The driver retries `work` on transient conflicts, so it must not have
 * side effects outside the database.
 */
export async function inTransaction<T>(database: Database, work: () => Promise<T>): Promise<T> {
  if (transactionSession.getStore()) return work();

  const session = database.client.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await transactionSession.run(session, work);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
