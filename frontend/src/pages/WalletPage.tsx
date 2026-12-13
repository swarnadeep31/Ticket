import { useState, type FormEvent } from 'react';
import { Button } from '../components/ui/Button';
import { useWallet } from '../wallet/WalletContext';
import { useToast } from '../components/Toast';
import { formatPrice } from '../lib/format';
import { play } from '../lib/sounds';
import { ArrowDownLeft, ArrowUpRight, Plus } from 'lucide-react';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';
import { AmbientBackground } from '../components/ui/AmbientBackground';
import { PageHeader } from '../components/ui/PageHeader';

const QUICK_AMOUNTS = [25, 50, 100, 250];
const MAX_TOP_UP = 5000;

const signed = (amount: number) => `${amount < 0 ? '−' : '+'}${formatPrice(Math.abs(amount))}`;

const TYPE_STYLE = {
  top_up: { Icon: Plus, label: 'Top-up', tone: 'bg-mint/15 text-mint' },
  purchase: { Icon: ArrowUpRight, label: 'Purchase', tone: 'bg-ink/5 text-ink' },
  refund: { Icon: ArrowDownLeft, label: 'Refund', tone: 'bg-plum/10 text-plum' },
} as const;

/** Demo wallet: balance, quick and custom top-ups, and the full history of movements. */
export function WalletPage() {
  const { balance, transactions, topUp } = useWallet();
  const toast = useToast();
  const [custom, setCustom] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async (amount: number) => {
    setBusy(true);
    try {
      await topUp(amount);
      play('paid');
      toast(`Added ${formatPrice(amount)} to your wallet`);
      setCustom('');
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const customAmount = Number(custom);
  const customValid = custom.trim() !== '' && customAmount > 0 && customAmount <= MAX_TOP_UP;

  const submitCustom = (e: FormEvent) => {
    e.preventDefault();
    if (customValid) add(Math.round(customAmount * 100) / 100);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Wallet" subtitle="Tickets are paid from here, and refunds come straight back." />

      <section className="relative isolate overflow-hidden rounded-[28px] bg-ink p-6 text-paper shadow-soft">
        <AmbientBackground className="-z-10 opacity-70" />
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-paper/60">Balance</p>
          <span className="rounded-full bg-paper/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-paper/70">
            Demo money
          </span>
        </div>
        <p data-testid="wallet-balance" className="mt-1 text-5xl font-extrabold">
          {balance === null ? '…' : <AnimatedNumber value={balance} format={formatPrice} />}
        </p>

        <div className="mt-6 grid grid-cols-4 gap-2">
          {QUICK_AMOUNTS.map((amount) => (
            <button
              key={amount}
              type="button"
              aria-label={`Add $${amount}`}
              disabled={busy}
              onClick={() => add(amount)}
              className="rounded-2xl bg-paper/10 py-3 text-sm font-bold backdrop-blur transition hover:bg-paper/20 active:scale-95 disabled:opacity-50"
            >
              +${amount}
            </button>
          ))}
        </div>
        <form onSubmit={submitCustom} className="mt-3 flex gap-2">
          <label htmlFor="custom-amount" className="sr-only">Custom amount</label>
          <input
            id="custom-amount"
            type="number"
            min="0.01"
            max={MAX_TOP_UP}
            step="0.01"
            inputMode="decimal"
            placeholder="Other amount"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            className="field flex-1 !border-paper/20 !bg-paper/10 !text-paper placeholder:!text-paper/50"
          />
          <Button type="submit" variant="accent" disabled={busy || !customValid}>
            Add money
          </Button>
        </form>
        <p className="mt-3 text-xs text-paper/50">
          This is a demo wallet: no real payment is taken. Up to {formatPrice(MAX_TOP_UP)} per top-up.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="label">History</h2>
        {transactions.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-line px-4 py-8 text-center text-ink-soft">No activity yet.</p>
        ) : (
          <ul aria-label="Wallet history" className="divide-y divide-line overflow-hidden rounded-[20px] bg-white shadow-soft">
            {transactions.map((t, i) => {
              const { Icon, tone } = TYPE_STYLE[t.type];
              return (
              <li key={t.id} className="t-rise flex items-center gap-3 px-4 py-3" style={{ '--i': i } as React.CSSProperties}>
                <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{t.description}</p>
                  <p className="text-xs text-ink-soft">
                    {TYPE_STYLE[t.type].label} · {new Date(t.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`font-bold ${t.amount < 0 ? 'text-ink' : 'text-mint'}`}>{signed(t.amount)}</p>
                  <p className="text-xs text-ink-soft">{formatPrice(t.balanceAfter)}</p>
                </div>
              </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
