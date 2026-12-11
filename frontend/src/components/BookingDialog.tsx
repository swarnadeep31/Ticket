import { useState, type FormEvent } from 'react';
import type { EventItem } from '../api/types';
import { formatDateTime, formatPrice } from '../lib/format';
import { Modal } from './Modal';

interface BookingDialogProps {
  event: EventItem;
  onConfirm: (tickets: number) => Promise<void>;
  onClose: () => void;
  /** Offered when the party may be bigger than the seats left (Seat Relay). */
  onNeedMoreSeats?: () => void;
  /** Bookings are paid from the wallet; when known, totals above it are blocked. */
  walletBalance?: number | null;
  onAddMoney?: () => void;
}

/** Lets the user choose how many tickets to book, within 1..seatsAvailable. */
export function BookingDialog({ event, onConfirm, onClose, onNeedMoreSeats, walletBalance, onAddMoney }: BookingDialogProps) {
  const max = event.seatsAvailable;
  const [raw, setRaw] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const count = Number(raw);
  const valid = raw.trim() !== '' && Number.isInteger(count) && count >= 1 && count <= max;
  const total = valid ? count * event.ticketPrice : 0;
  const canAfford = walletBalance == null || total <= walletBalance + 1e-9;
  const step = (delta: number) => setRaw(String(Math.min(max, Math.max(1, (valid ? count : 1) + delta))));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setSubmitting(true);
    setServerError(null);
    try {
      await onConfirm(count);
    } catch (err) {
      setServerError((err as Error).message);
      setSubmitting(false);
    }
  };

  return (
    <Modal title={event.name} subtitle={`${event.venue} · ${formatDateTime(event.startsAt)}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <label htmlFor="ticket-count" className="label">
          Number of tickets
        </label>
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Remove a ticket" className="btn-ghost h-12 w-12 !p-0 text-xl" onClick={() => step(-1)} disabled={!valid || count <= 1}>
            −
          </button>
          <input
            id="ticket-count"
            type="number"
            inputMode="numeric"
            min={1}
            max={max}
            step={1}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            aria-invalid={!valid}
            aria-describedby="ticket-help"
            className="field h-12 w-24 text-center text-lg font-bold"
          />
          <button type="button" aria-label="Add a ticket" className="btn-ghost h-12 w-12 !p-0 text-xl" onClick={() => step(1)} disabled={valid && count >= max}>
            +
          </button>
          <span id="ticket-help" className="text-sm text-ink-soft">
            {max} available
          </span>
        </div>

        {onNeedMoreSeats && (
          <button type="button" onClick={onNeedMoreSeats} className="mt-2 text-xs font-semibold text-plum underline-offset-2 hover:underline">
            Need more than {max}? Join the waitlist
          </button>
        )}

        {!valid && (
          <p role="alert" className="mt-3 text-sm font-medium text-coral-deep">
            Choose between 1 and {max} tickets.
          </p>
        )}
        {valid && !canAfford && (
          <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-coral/10 px-3 py-2 text-sm text-coral-deep">
            <span>Not enough in your wallet for {count} tickets.</span>
            {onAddMoney && (
              <button type="button" className="font-bold underline" onClick={onAddMoney}>
                Add money
              </button>
            )}
          </div>
        )}
        {valid && canAfford && serverError && (
          <p role="alert" className="mt-3 rounded-xl bg-coral/10 px-3 py-2 text-sm text-coral-deep">
            {serverError}
          </p>
        )}

        <div className="mt-6 flex items-end justify-between rounded-2xl bg-white p-4">
          <div className="text-sm text-ink-soft">
            {valid ? count : '–'} × {formatPrice(event.ticketPrice)}
          </div>
          <div className="text-right">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-soft">Total</span>
            <span data-testid="booking-total" className="text-2xl font-extrabold">
              {formatPrice(total)}
            </span>
          </div>
        </div>

        {walletBalance != null && (
          <p className="mt-3 text-center text-xs text-ink-soft">
            💳 Paid from your wallet · balance {formatPrice(walletBalance)}
          </p>
        )}
        <button type="submit" className="btn-accent mt-3 w-full py-3 text-base" disabled={!valid || !canAfford || submitting}>
          {submitting ? 'Booking…' : 'Confirm booking'}
        </button>
      </form>
    </Modal>
  );
}
