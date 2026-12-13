import { useCallback, useRef, useState, type FormEvent } from 'react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../auth/AuthContext';
import { doorApi } from '../api/endpoints';
import { ApiError } from '../api/client';
import type { Attendance, CheckInResult } from '../api/types';
import { CameraScanner, cameraScanningSupported } from '../components/CameraScanner';
import { pluralize } from '../lib/format';
import { play } from '../lib/sounds';
import { Camera } from 'lucide-react';
import { motion } from 'motion/react';
import { PageHeader } from '../components/ui/PageHeader';
import { SuccessCheck } from '../components/ui/SuccessCheck';
import { EASE_OUT } from '../lib/motion';

interface ScanLogEntry {
  id: number;
  code: string;
  ok: boolean;
  message: string;
  at: Date;
}

const localTime = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

/** Turns a refusal into words for door staff, using their local time where the API gives a timestamp. */
function refusalMessage(err: unknown): string {
  const details = err instanceof ApiError ? err.details : undefined;
  if (typeof details?.checkedInAt === 'string') return `Already checked in at ${localTime(details.checkedInAt)}`;
  if (typeof details?.opensAt === 'string') {
    return `Too early: check-in opens ${new Date(details.opensAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`;
  }
  return (err as Error).message;
}

type Outcome = { kind: 'admitted'; result: CheckInResult } | { kind: 'refused'; message: string } | null;

/** Admin door scanner: admit tickets by code or camera and watch attendance fill up. */
export function DoorPage() {
  const { token } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [attendance, setAttendance] = useState<(Attendance & { eventName: string }) | null>(null);
  const [log, setLog] = useState<ScanLogEntry[]>([]);
  const [scanning, setScanning] = useState(false);
  // Re-keys the result card so every scan replays its entrance (check or shake).
  const [scanId, setScanId] = useState(0);

  const record = (entry: Omit<ScanLogEntry, 'id' | 'at'>) =>
    setLog((list) => [{ ...entry, id: Date.now() + Math.random(), at: new Date() }, ...list].slice(0, 8));

  const admit = useCallback(
    async (raw: string) => {
      const typed = raw.trim();
      if (!typed) return;
      setBusy(true);
      try {
        const result = await doorApi.checkIn(token, typed);
        setOutcome({ kind: 'admitted', result });
        setScanId((n) => n + 1);
        play('landed');
        record({ code: result.booking.ticketCode, ok: true, message: `Admitted ${result.holder.name}` });
        const stats = await doorApi.attendance(token, result.booking.eventId).catch(() => null);
        if (stats) setAttendance({ ...stats, eventName: result.booking.event.name });
      } catch (err) {
        const message = refusalMessage(err);
        setOutcome({ kind: 'refused', message });
        setScanId((n) => n + 1);
        play('buzz');
        record({ code: typed.toUpperCase(), ok: false, message });
      } finally {
        setCode('');
        setBusy(false);
        inputRef.current?.focus();
      }
    },
    [token],
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    admit(code);
  };

  const onCameraScan = useCallback(
    (value: string) => {
      setScanning(false);
      admit(value);
    },
    [admit],
  );

  const percent = attendance && attendance.ticketsBooked > 0 ? Math.round((attendance.ticketsCheckedIn / attendance.ticketsBooked) * 100) : 0;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Door" subtitle="Scan or type a ticket code. Each ticket gets in once." />

      <form onSubmit={submit} className="mt-8 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="ticket-code" className="sr-only">Ticket code</label>
        <input
          id="ticket-code"
          ref={inputRef}
          autoFocus
          autoComplete="off"
          spellCheck={false}
          placeholder="STB-XXXX-XXXX"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="field flex-1 py-4 text-center font-mono text-2xl font-bold uppercase tracking-[0.2em] placeholder:tracking-[0.2em]"
        />
        <Button type="submit" variant="primary" className="px-8 py-4 text-base" disabled={busy || !code.trim()} magnetic>
          {busy ? 'Checking…' : 'Admit'}
        </Button>
      </form>
      {cameraScanningSupported && !scanning && (
        <button type="button" className="mt-3 text-sm font-semibold text-plum underline-offset-4 hover:underline" onClick={() => setScanning(true)}>
          <Camera aria-hidden className="mr-1 inline h-4 w-4 align-[-3px]" /> Scan with camera
        </button>
      )}
      {scanning && (
        <div className="mt-4">
          <CameraScanner onScan={onCameraScan} onClose={() => setScanning(false)} />
        </div>
      )}

      <div className="mt-6" aria-live="polite">
        {outcome?.kind === 'admitted' && (
          <div key={scanId} role="status" className="t-reveal flex items-start gap-5 rounded-[28px] bg-mint p-6 text-white shadow-soft">
            <SuccessCheck size={64} className="shrink-0 text-white/90 [&_path]:stroke-mint" />
            <div className="min-w-0">
            <p className="text-sm font-bold uppercase tracking-wider text-white/80">Valid ticket</p>
            <p className="mt-1 text-5xl font-extrabold">Admit {outcome.result.booking.tickets}</p>
            <p className="mt-3 text-xl font-bold">{outcome.result.holder.name}</p>
            <p className="text-white/85">
              {outcome.result.booking.event.name} · <span className="font-mono">{outcome.result.booking.ticketCode}</span>
            </p>
            </div>
          </div>
        )}
        {outcome?.kind === 'refused' && (
          <div key={scanId} role="alert" className="t-shake rounded-[28px] bg-coral p-6 text-white shadow-soft">
            <p className="text-sm font-bold uppercase tracking-wider text-white/80">Do not admit</p>
            <p className="mt-2 text-xl font-bold">{outcome.message}</p>
          </div>
        )}
      </div>

      {attendance && (
        <section className="t-reveal mt-6 rounded-[20px] bg-white p-5 shadow-soft" aria-label="Attendance">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-bold">{attendance.eventName}</p>
            <p className="text-sm text-ink-soft">
              {attendance.ticketsCheckedIn} of {pluralize(attendance.ticketsBooked, 'ticket')} admitted
            </p>
          </div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-paper-deep" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Share of tickets admitted">
            <motion.div className="h-full rounded-full bg-mint" animate={{ width: `${percent}%` }} transition={{ duration: 0.6, ease: EASE_OUT }} />
          </div>
        </section>
      )}

      {log.length > 0 && (
        <section className="mt-8">
          <h2 className="label">Recent scans</h2>
          <ul aria-label="Recent scans" className="divide-y divide-line rounded-2xl bg-white/60">
            {log.map((entry) => (
              <li key={entry.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span aria-hidden className={entry.ok ? 'text-mint' : 'text-coral'}>{entry.ok ? '●' : '●'}</span>
                <span className="font-mono font-bold">{entry.code}</span>
                <span className="flex-1 truncate text-ink-soft">{entry.message}</span>
                <time className="text-xs text-ink-soft">{entry.at.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
