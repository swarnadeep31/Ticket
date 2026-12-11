import type { Database } from '../db/database.js';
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

interface TransactionRow {
  id: number;
  type: WalletTransactionType;
  amount_cents: number;
  balance_after_cents: number;
  description: string;
  booking_id: number | null;
  created_at: string;
}

const toTransaction = (row: TransactionRow): WalletTransaction => ({
  id: row.id,
  type: row.type,
  amount: fromCents(row.amount_cents),
  balanceAfter: fromCents(row.balance_after_cents),
  description: row.description,
  bookingId: row.booking_id,
  createdAt: row.created_at,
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

/** Wallet balances (on the users table) and the append-only ledger of movements. */
export class WalletRepository {
  constructor(private readonly db: Database) {}

  balanceCents(userId: number): number {
    const row = this.db.prepare('SELECT wallet_balance_cents AS cents FROM users WHERE id = ?').get(userId) as
      | { cents: number }
      | undefined;
    return row?.cents ?? 0;
  }

  /**
   * Applies a signed movement and records it. Returns null, changing nothing,
   * if a debit would take the balance below zero. Call inside a transaction.
   */
  apply(entry: LedgerEntry): WalletTransaction | null {
    const updated = this.db
      .prepare(
        `UPDATE users SET wallet_balance_cents = wallet_balance_cents + ?
         WHERE id = ? AND wallet_balance_cents + ? >= 0`,
      )
      .run(entry.amountCents, entry.userId, entry.amountCents);
    if (Number(updated.changes) === 0) return null;

    const result = this.db
      .prepare(
        `INSERT INTO wallet_transactions
           (user_id, type, amount_cents, balance_after_cents, description, booking_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        entry.userId,
        entry.type,
        entry.amountCents,
        this.balanceCents(entry.userId),
        entry.description,
        entry.bookingId ?? null,
        entry.createdAt,
      );
    const row = this.db
      .prepare('SELECT * FROM wallet_transactions WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as unknown as TransactionRow;
    return toTransaction(row);
  }

  history(userId: number, limit = 50): WalletTransaction[] {
    const rows = this.db
      .prepare('SELECT * FROM wallet_transactions WHERE user_id = ? ORDER BY id DESC LIMIT ?')
      .all(userId, limit) as unknown as TransactionRow[];
    return rows.map(toTransaction);
  }
}
