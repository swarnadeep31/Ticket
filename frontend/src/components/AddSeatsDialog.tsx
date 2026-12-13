import { useState, type FormEvent } from 'react';
import { Button } from './ui/Button';
import type { EventItem } from '../api/types';
import { pluralize } from '../lib/format';
import { Modal } from './Modal';

interface AddSeatsDialogProps {
  event: EventItem;
  onSubmit: (seats: number) => Promise<void>;
  onClose: () => void;
}

/** Admin dialog to release more seats for an event. */
export function AddSeatsDialog({ event, onSubmit, onClose }: AddSeatsDialogProps) {
  const [seats, setSeats] = useState('50');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const count = Number(seats);
  const valid = Number.isInteger(count) && count >= 1;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    try {
      await onSubmit(count);
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  };

  return (
    <Modal title="Add seats" subtitle={`${event.name} currently has ${pluralize(event.seatsAvailable, 'seat')} available.`} onClose={onClose}>
      <form onSubmit={submit}>
        <label className="label" htmlFor="add-seats">Seats to add</label>
        <input id="add-seats" type="number" min={1} step={1} className="field text-lg font-bold" value={seats} onChange={(e) => setSeats(e.target.value)} />
        {valid && (
          <p className="mt-2 text-sm text-ink-soft">New total: {pluralize(event.seatsAvailable + count, 'seat')}</p>
        )}
        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-coral/10 px-3 py-2 text-sm text-coral-deep">{error}</p>
        )}
        <Button type="submit" variant="accent" className="mt-5 w-full" disabled={!valid || saving}>
          {saving ? 'Adding…' : 'Add seats'}
        </Button>
      </form>
    </Modal>
  );
}
