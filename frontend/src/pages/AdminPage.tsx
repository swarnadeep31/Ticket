import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { adminApi, eventsApi } from '../api/endpoints';
import type { AdminBooking, AdminUser, EventItem, EventWithStats, Role, SiteOverview } from '../api/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventFormDialog } from '../components/EventFormDialog';
import { ErrorBanner, LoadingGrid } from '../components/States';
import { useToast } from '../components/Toast';
import { formatDateTime, formatPrice } from '../lib/format';

type Tab = 'users' | 'events' | 'bookings';
type Dialog = { kind: 'delete-user'; user: AdminUser } | { kind: 'delete-event'; event: EventItem } | { kind: 'edit-event'; event: EventItem } | null;

const ROLES: { value: Role; label: string }[] = [
  { value: 'user', label: 'Ticket buyer' },
  { value: 'owner', label: 'Host' },
  { value: 'admin', label: 'Admin' },
];

/** The site owner's control room: every user, event and booking, with moderation tools. */
export function AdminPage() {
  const { token, user: me } = useAuth();
  const toast = useToast();
  const [overview, setOverview] = useState<SiteOverview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [events, setEvents] = useState<EventWithStats[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('users');
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = useCallback(() => setDialog(null), []);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [o, u, e, b] = await Promise.all([
        adminApi.overview(token),
        adminApi.users(token),
        adminApi.events(token),
        adminApi.bookings(token),
      ]);
      setOverview(o);
      setUsers(u);
      setEvents(e);
      setBookings(b);
    } catch (err) {
      setError((err as Error).message);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const changeRole = async (target: AdminUser, role: Role) => {
    try {
      const updated = await adminApi.changeRole(token, target.id, role);
      setUsers((list) => list.map((u) => (u.id === target.id ? { ...u, role: updated.role } : u)));
      toast(`${target.name} is now ${ROLES.find((r) => r.value === role)!.label.toLowerCase()}`);
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  };

  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!overview) return <LoadingGrid />;

  return (
    <>
      <section className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Admin</h1>
          <p className="mt-2 text-ink-soft">Everything happening on stubs, in one place.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/host" className="btn-ghost">Your events</Link>
          <Link to="/door" className="btn-ghost">📷 Door</Link>
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat id="users" label="Users" value={String(overview.users.total)} note={`${overview.users.owner} hosts · ${overview.users.admin} admins`} />
        <Stat id="events" label="Events" value={String(overview.events.total)} note={`${overview.events.upcoming} upcoming`} />
        <Stat id="tickets" label="Tickets sold" value={String(overview.ticketsSold)} note={`${overview.bookings.confirmed} bookings · ${overview.bookings.cancelled} cancelled`} />
        <Stat id="revenue" label="Revenue" value={formatPrice(overview.revenue)} note="confirmed bookings" />
        <Stat id="wallets" label="In wallets" value={formatPrice(overview.walletBalances)} note="demo money" />
      </dl>

      <div role="tablist" aria-label="Admin sections" className="mt-10 flex gap-2 border-b border-line">
        {(['users', 'events', 'bookings'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold capitalize ${tab === t ? 'border-ink text-ink' : 'border-transparent text-ink-soft hover:text-ink'}`}
          >
            {t} <span className="text-ink-soft">({t === 'users' ? users.length : t === 'events' ? events.length : bookings.length})</span>
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-4 overflow-x-auto rounded-3xl bg-white shadow-[0_1px_0_#d9cfbc]">
        {tab === 'users' && (
          <Table head={['Name', 'Email', 'Role', 'Wallet', 'Bookings', 'Hosting', '']}>
            {users.map((u) => {
              const self = u.id === me?.id;
              return (
                <tr key={u.id}>
                  <Td className="font-semibold">{u.name}{self && <span className="ml-1 text-xs text-ink-soft">(you)</span>}</Td>
                  <Td>{u.email}</Td>
                  <Td>
                    <select
                      aria-label={`Role for ${u.name}`}
                      value={u.role}
                      disabled={self}
                      onChange={(e) => changeRole(u, e.target.value as Role)}
                      className="rounded-lg border border-line bg-white px-2 py-1 text-sm disabled:opacity-60"
                    >
                      {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </select>
                  </Td>
                  <Td>{formatPrice(u.walletBalance)}</Td>
                  <Td>{u.bookings}</Td>
                  <Td>{u.eventsHosted}</Td>
                  <Td>
                    <button type="button" disabled={self} onClick={() => setDialog({ kind: 'delete-user', user: u })} className="text-xs font-semibold text-coral-deep hover:underline disabled:invisible">
                      Delete
                    </button>
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
        {tab === 'events' && (
          <Table head={['Event', 'Host', 'Date', 'Sold', 'Revenue', '']}>
            {events.map((e) => (
              <tr key={e.id}>
                <Td>
                  <span className="font-semibold">{e.name}</span>
                  <span className="block font-mono text-[11px] text-ink-soft">{e.code}</span>
                </Td>
                <Td>{e.ownerName ?? <span className="text-ink-soft">—</span>}</Td>
                <Td>{formatDateTime(e.startsAt)}</Td>
                <Td>{e.ticketsSold} / {e.ticketsSold + e.seatsAvailable}</Td>
                <Td>{formatPrice(e.revenue)}</Td>
                <Td>
                  <div className="flex gap-3 text-xs font-semibold">
                    <button type="button" onClick={() => setDialog({ kind: 'edit-event', event: e })} className="hover:underline">Edit</button>
                    <button type="button" onClick={() => setDialog({ kind: 'delete-event', event: e })} className="text-coral-deep hover:underline">Delete</button>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
        {tab === 'bookings' && (
          <Table head={['Ticket', 'Buyer', 'Event', 'Tickets', 'Total', 'Status', 'Booked']}>
            {bookings.map((b) => (
              <tr key={b.id}>
                <Td className="font-mono text-xs">{b.ticketCode}</Td>
                <Td>{b.user.name}<span className="block text-xs text-ink-soft">{b.user.email}</span></Td>
                <Td>{b.event.name}</Td>
                <Td>{b.tickets}</Td>
                <Td>{formatPrice(b.totalPrice)}</Td>
                <Td>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${b.status === 'confirmed' ? 'bg-mint/15 text-mint' : 'bg-ink/10 text-ink-soft'}`}>
                    {b.checkedInAt ? 'admitted' : b.status}
                  </span>
                </Td>
                <Td className="text-xs text-ink-soft">{new Date(b.bookedAt).toLocaleDateString()}</Td>
              </tr>
            ))}
          </Table>
        )}
      </div>

      {dialog?.kind === 'delete-user' && (
        <ConfirmDialog
          title={`Delete ${dialog.user.name}?`}
          message="Their account is removed, their upcoming bookings are cancelled and the seats released. Events they host stay listed without a host."
          confirmLabel="Delete account"
          onClose={close}
          onConfirm={async () => {
            await adminApi.deleteUser(token, dialog.user.id);
            setUsers((list) => list.filter((u) => u.id !== dialog.user.id));
            toast('Account deleted');
            adminApi.overview(token).then(setOverview, () => {});
          }}
        />
      )}
      {dialog?.kind === 'delete-event' && (
        <ConfirmDialog
          title="Delete event?"
          message={`"${dialog.event.name}" will be removed and, if it hasn't happened yet, every ticket holder refunded.`}
          confirmLabel="Delete event"
          onClose={close}
          onConfirm={async () => {
            await eventsApi.remove(token, dialog.event.id);
            toast('Event deleted');
            await load();
          }}
        />
      )}
      {dialog?.kind === 'edit-event' && (
        <EventFormDialog
          event={dialog.event}
          onClose={close}
          onSubmit={async ({ seatsAvailable: _ignored, ...details }) => {
            await eventsApi.update(token, dialog.event.id, details);
            toast('Event updated');
            await load();
          }}
        />
      )}
    </>
  );
}

function Stat({ id, label, value, note }: { id: string; label: string; value: string; note: string }) {
  return (
    <div className="rounded-3xl bg-white p-4 shadow-[0_1px_0_#d9cfbc]">
      <dt className="text-xs font-semibold uppercase tracking-wider text-ink-soft">{label}</dt>
      <dd data-testid={`stat-${id}`} className="mt-1 text-2xl font-extrabold">{value}</dd>
      <dd className="text-xs text-ink-soft">{note}</dd>
    </div>
  );
}

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <table className="w-full min-w-[720px] text-left text-sm">
      <thead className="text-xs uppercase tracking-wider text-ink-soft">
        <tr>{head.map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-line">{children}</tbody>
    </table>
  );
}

function Td({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>;
}
