import { inTransaction, type Database } from '../db/database.js';
import { PaymentRequiredError } from '../errors.js';
import { fromCents, toCents } from '../money.js';
import type { WalletRepository, WalletTransaction } from '../repositories/walletRepository.js';

export const MAX_TOP_UP = 5000;

export interface WalletSummary {
  balance: number;
  transactions: WalletTransaction[];
}

/**
 * Demo wallet: users add money (no real payment gateway yet), bookings are
 * paid from the balance and refunds go back to it. Every movement is
 * recorded in the ledger with the balance it left behind.
 */
export class WalletService {
  constructor(
    private readonly db: Database,
    private readonly wallets: WalletRepository,
    private readonly now: () => Date,
  ) {}

  summary(userId: number): WalletSummary {
    return { balance: fromCents(this.wallets.balanceCents(userId)), transactions: this.wallets.history(userId) };
  }

  topUp(userId: number, amount: number): { balance: number; transaction: WalletTransaction } {
    return inTransaction(this.db, () => {
      const transaction = this.wallets.apply({
        userId,
        type: 'top_up',
        amountCents: toCents(amount),
        description: 'Demo top-up',
        createdAt: this.now().toISOString(),
      })!;
      return { balance: transaction.balanceAfter, transaction };
    });
  }

  /** Takes payment for a booking, or throws 402 without changing anything. */
  charge(userId: number, amountCents: number, description: string, bookingId: number): void {
    const paid = this.wallets.apply({
      userId,
      type: 'purchase',
      amountCents: -amountCents,
      description,
      bookingId,
      createdAt: this.now().toISOString(),
    });
    if (!paid) {
      const balance = fromCents(this.wallets.balanceCents(userId));
      const required = fromCents(amountCents);
      throw new PaymentRequiredError(
        `Insufficient wallet balance: this costs ${required.toFixed(2)} but you have ${balance.toFixed(2)}`,
        { required, balance },
      );
    }
  }

  refund(userId: number, amountCents: number, description: string, bookingId: number | null): void {
    this.wallets.apply({
      userId,
      type: 'refund',
      amountCents,
      description,
      bookingId,
      createdAt: this.now().toISOString(),
    });
  }
}
