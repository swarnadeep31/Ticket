import { useState, type FormEvent } from 'react';
import { Button } from './ui/Button';
import { CATEGORIES, type Category, type EventInput, type EventItem } from '../api/types';
import { categoryLabel } from '../lib/categories';
import { toLocalInputValue } from '../lib/format';
import { Modal } from './Modal';

interface EventFormDialogProps {
  /** When given, the form edits this event; otherwise it creates a new one. */
  event?: EventItem;
  onSubmit: (input: EventInput) => Promise<void>;
  onClose: () => void;
}

/** Admin form for creating or editing an event. Seats are only set on creation. */
export function EventFormDialog({ event, onSubmit, onClose }: EventFormDialogProps) {
  const editing = Boolean(event);
  const [form, setForm] = useState({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: (event?.category ?? 'concert') as Category,
    startsAt: event ? toLocalInputValue(event.startsAt) : '',
    ticketPrice: event ? String(event.ticketPrice) : '',
    seatsAvailable: event ? String(event.seatsAvailable) : '100',
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.startsAt) return setError('Please choose a date and time.');
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        code: form.code.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        startsAt: new Date(form.startsAt).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
      });
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  };

  return (
    <Modal title={editing ? 'Edit event' : 'New event'} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="label" htmlFor="ev-name">Name</label>
          <input id="ev-name" className="field" required value={form.name} onChange={set('name')} />
        </div>
        <div>
          <label className="label" htmlFor="ev-code">Event code</label>
          <input id="ev-code" className="field font-mono uppercase" required pattern="[A-Za-z0-9_\-]+" value={form.code} onChange={set('code')} placeholder="ROCK-2030" />
        </div>
        <div>
          <label className="label" htmlFor="ev-category">Category</label>
          <select id="ev-category" className="field" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{categoryLabel(c)}</option>
            ))}
          </select>
        </div>
        <div className="col-span-2">
          <label className="label" htmlFor="ev-venue">Venue</label>
          <input id="ev-venue" className="field" required value={form.venue} onChange={set('venue')} />
        </div>
        <div className="col-span-2">
          <label className="label" htmlFor="ev-date">Date &amp; time</label>
          <input id="ev-date" type="datetime-local" className="field" required value={form.startsAt} onChange={set('startsAt')} />
        </div>
        <div className={editing ? 'col-span-2' : ''}>
          <label className="label" htmlFor="ev-price">Ticket price ($)</label>
          <input id="ev-price" type="number" min="0" step="0.01" className="field" required value={form.ticketPrice} onChange={set('ticketPrice')} />
        </div>
        {!editing && (
          <div>
            <label className="label" htmlFor="ev-seats">Seats</label>
            <input id="ev-seats" type="number" min="0" step="1" className="field" required value={form.seatsAvailable} onChange={set('seatsAvailable')} />
          </div>
        )}

        {error && (
          <p role="alert" className="col-span-2 rounded-xl bg-coral/10 px-3 py-2 text-sm text-coral-deep">
            {error}
          </p>
        )}
        <div className="col-span-2 mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <Button type="submit" variant="accent" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
