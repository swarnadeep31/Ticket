import { useState } from 'react';
import type { WaitlistEntry } from '../api/types';
import { countdown } from '../lib/countdown';
import { pluralize } from '../lib/format';
import { useNow } from '../hooks/useNow';

interface SeatOfferBannerProps {
  entries: WaitlistEntry[];
  onClaim: (entry: WaitlistEntry) => Promise<void>;
  /** Fixed clock for tests; otherwise ticks every second. */
  now?: Date;
}

/** Prominent notice, shown on every page, when the Seat Relay is holding seats for the user. */
export function SeatOfferBanner({ entries, onClaim, now }: SeatOfferBannerProps) {
  const liveNow = useNow(1000);
  const clock = now ?? liveNow;
  const offers = entries.filter((e) => e.status === 'offered' && e.offerExpiresAt && new Date(e.offerExpiresAt) > clock);
  if (offers.length === 0) return null;

  return (
    <div className="space-y-2">
      {offers.map((offer) => (
        <OfferRow key={offer.id} offer={offer} now={clock} onClaim={onClaim} />
      ))}
    </div>
  );
}

function OfferRow({ offer, now, onClaim }: { offer: WaitlistEntry; now: Date; onClaim: (entry: WaitlistEntry) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-ink p-4 text-paper sm:flex-row sm:items-center">
      <span aria-hidden className="text-2xl">🔁</span>
      <p className="flex-1 text-sm">
        <span className="font-bold">
          {`${pluralize(offer.tickets, 'seat')} ${offer.tickets === 1 ? 'is' : 'are'} being held for you at ${offer.event.name}.`}
        </span>{' '}
        Claim them before the timer runs out.
      </p>
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-lg font-bold text-coral" aria-label="Time left to claim">
          {countdown(offer.offerExpiresAt!, now)}
        </span>
        <button
          type="button"
          className="btn-accent"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onClaim(offer);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? 'Claiming…' : 'Claim seats'}
        </button>
      </div>
    </div>
  );
}
