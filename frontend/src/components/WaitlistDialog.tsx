import { useState, type FormEvent } from 'react';
import { Button } from './ui/Button';
import type { EventItem } from '../api/types';
import { pluralize } from '../lib/format';
import { Modal } from './Modal';
import { Repeat, Ticket, Timer, type LucideIcon } from 'lucide-react';

const MAX_PARTY = 10;

interface WaitlistDialogProps {
  event: EventItem;
  onConfirm: (tickets: number) => Promise<void>;
  onClose: () => void;
}

/** Join an event's Seat Relay line, choosing how many seats the party needs. */
export function WaitlistDialog({ event, onConfirm, onClose }: WaitlistDialogProps) {
  // You can only queue for more seats than are currently free.
  const minParty = Math.min(MAX_PARTY, event.seatsAvailable + 1);
  const [party, setParty] = useState(minParty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onConfirm(party);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <Modal title="Join the Seat Relay" subtitle={event.name} onClose={onClose}>
      <ol className="mb-6 space-y-3 text-sm">
        {(
          [
          [Ticket, 'Take a place in line for the seats you need.'],
          [Repeat, 'When seats free up, the first person in line whose party fits gets them.'],
          [Timer, 'Freed seats are held for you for 30 minutes. Nobody else can book them.'],
          ] as [LucideIcon, string][]
        ).map(([Icon, text], i) => (
          <li key={text} className="t-rise flex gap-3" style={{ '--i': i } as React.CSSProperties}>
            <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-paper-deep text-coral-deep">
              <Icon className="h-4 w-4" />
            </span>
            <span className="text-ink-soft">{text}</span>
          </li>
        ))}
      </ol>

      <form onSubmit={submit}>
        <span className="label" id="party-label">Seats needed</span>
        <div className="flex items-center gap-3" role="group" aria-labelledby="party-label">
          <button type="button" aria-label="Remove a person" className="btn-ghost h-12 w-12 !p-0 text-xl" disabled={party <= minParty} onClick={() => setParty((p) => p - 1)}>
            −
          </button>
          <output className="w-16 text-center text-2xl font-extrabold" aria-live="polite">{party}</output>
          <button type="button" aria-label="Add a person" className="btn-ghost h-12 w-12 !p-0 text-xl" disabled={party >= MAX_PARTY} onClick={() => setParty((p) => p + 1)}>
            +
          </button>
          <span className="text-sm text-ink-soft">{pluralize(party, 'seat')}</span>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-coral/10 px-3 py-2 text-sm text-coral-deep">{error}</p>
        )}
        <Button type="submit" variant="accent" className="mt-6 w-full py-3 text-base" disabled={busy}>
          {busy ? 'Joining…' : 'Join the line'}
        </Button>
      </form>
    </Modal>
  );
}
