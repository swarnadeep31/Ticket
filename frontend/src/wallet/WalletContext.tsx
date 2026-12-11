import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import { walletApi } from '../api/endpoints';
import type { WalletTransaction } from '../api/types';

interface WalletContextValue {
  /** Null until first loaded. */
  balance: number | null;
  transactions: WalletTransaction[];
  refresh: () => Promise<void>;
  topUp: (amount: number) => Promise<void>;
}

const WalletContext = createContext<WalletContextValue | null>(null);

/** The signed-in user's demo wallet, shared by the header, home screen and checkout. */
export function WalletProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [balance, setBalance] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);

  const refresh = useCallback(async () => {
    if (!token) {
      setBalance(null);
      setTransactions([]);
      return;
    }
    try {
      const summary = await walletApi.summary(token);
      setBalance(summary.balance);
      setTransactions(summary.transactions);
    } catch {
      /* non-critical: keep the last known balance */
    }
  }, [token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo<WalletContextValue>(
    () => ({
      balance,
      transactions,
      refresh,
      topUp: async (amount) => {
        await walletApi.topUp(token, amount);
        await refresh();
      },
    }),
    [balance, transactions, refresh, token],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletContextValue {
  const context = useContext(WalletContext);
  if (!context) throw new Error('useWallet must be used inside <WalletProvider>');
  return context;
}
