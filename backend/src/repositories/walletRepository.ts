import { COLLECTIONS, type Database } from '../db/database.js';
import { fromCents } from '../money.js';

export type WalletTransactionType = 'top_up' | 'purchase' | 'refund';

export interface WalletTransaction {
  id: number;
  type: WalletTransactionType;
  /** Positive for money in, negative for money out. */
  amount: number;
  balanceAfter: number;
  description: string;
  bookingId: number | null;
  createdAt: string;
}

interface TransactionDocument {
  _id: number;
  userId: number;
  type: WalletTransactionType;
  amountCents: number;
  balanceAfterCents: number;
  description: string;
  bookingId: number | null;
  createdAt: string;
}

const toTransaction = (doc: TransactionDocument): WalletTransaction => ({
  id: doc._id,
  type: doc.type,
  amount: fromCents(doc.amountCents),
  balanceAfter: fromCents(doc.balanceAfterCents),
  description: doc.description,
  bookingId: doc.bookingId,
  createdAt: doc.createdAt,
});

export interface LedgerEntry {
  userId: number;
  type: WalletTransactionType;
  /** Signed: credits positive, debits negative. */
  amountCents: number;
  description: string;
  bookingId?: number | null;
  createdAt: string;
}

/** Wallet balances (on user documents) and the append-only ledger of movements. */
export class WalletRepository {
  constructor(private readonly db: Database) {}

  private get users() {
    return this.db.collection<{ _id: number; walletBalanceCents: number }>(COLLECTIONS.users);
  }

  private get ledger() {
    return this.db.collection<TransactionDocument>(COLLECTIONS.wallet);
  }

  async balanceCents(userId: number): Promise<number> {
    const user = await this.users.findOne({ _id: userId }, { projection: { walletBalanceCents: 1 }, ...this.db.options() });
    return user?.walletBalanceCents ?? 0;
  }

  /**
   * Applies a signed movement and records it. Returns null, changing nothing,
   * if a debit would take the balance below zero. Call inside a transaction.
   */
  async apply(entry: LedgerEntry): Promise<WalletTransaction | null> {
    const user = await this.users.findOneAndUpdate(
      { _id: entry.userId, walletBalanceCents: { $gte: -entry.amountCents } },
      { $inc: { walletBalanceCents: entry.amountCents } },
      { returnDocument: 'after', ...this.db.options() },
    );
    if (!user) return null;

    const doc: TransactionDocument = {
      _id: await this.db.nextId(COLLECTIONS.wallet),
      userId: entry.userId,
      type: entry.type,
      amountCents: entry.amountCents,
      balanceAfterCents: user.walletBalanceCents,
      description: entry.description,
      bookingId: entry.bookingId ?? null,
      createdAt: entry.createdAt,
    };
    await this.ledger.insertOne(doc, this.db.options());
    return toTransaction(doc);
  }

  async history(userId: number, limit = 50): Promise<WalletTransaction[]> {
    const docs = await this.ledger.find({ userId }, { sort: { _id: -1 }, limit, ...this.db.options() }).toArray();
    return docs.map(toTransaction);
  }

  /** Demo money currently held across every wallet. */
  async totalBalanceCents(): Promise<number> {
    const [row] = await this.users
      .aggregate<{ cents: number }>([{ $group: { _id: null, cents: { $sum: '$walletBalanceCents' } } }], this.db.options())
      .toArray();
    return row?.cents ?? 0;
  }
}
