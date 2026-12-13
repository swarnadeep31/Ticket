import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { adminApi, eventsApi } from '../api/endpoints';
import type { AdminBooking, AdminUser, EventItem, EventWithStats, Role, SiteOverview } from '../api/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventFormDialog } from '../components/EventFormDialog';
import { ErrorBanner, LoadingRows } from '../components/States';
import { BarChart3, Banknote, CalendarDays, ScanLine, Ticket, Users, Wallet, Megaphone } from 'lucide-react';
import { BarChart } from '../components/ui/BarChart';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';
import { StatWidget } from '../components/ui/StatWidget';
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
  if (!overview) return <LoadingRows rows={4} />;

  return (
    <>
      <PageHeader
        title="Admin"
        subtitle="Everything happening on stubs, in one place."
        actions={
          <>
            <Link to="/host" className="btn-ghost active:scale-95">
              <Megaphone aria-hidden className="h-4 w-4" /> Your events
            </Link>
            <Link to="/door" className="btn-ghost active:scale-95">
              <ScanLine aria-hidden className="h-4 w-4" /> Door
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatWidget index={0} id="users" label="Users" value={overview.users.total} note={`${overview.users.owner} hosts · ${overview.users.admin} admins`} icon={<Users className="h-5 w-5" />} />
        <StatWidget index={1} id="events" label="Events" value={overview.events.total} note={`${overview.events.upcoming} upcoming`} icon={<CalendarDays className="h-5 w-5" />} />
        <StatWidget index={2} id="tickets" label="Tickets sold" value={overview.ticketsSold} note={`${overview.bookings.confirmed} bookings · ${overview.bookings.cancelled} cancelled`} icon={<Ticket className="h-5 w-5" />} />
        <StatWidget index={3} id="revenue" label="Revenue" value={overview.revenue} format={formatPrice} note="confirmed bookings" icon={<Banknote className="h-5 w-5" />} />
        <StatWidget index={4} id="wallets" label="In wallets" value={overview.walletBalances} format={formatPrice} note="demo money" icon={<Wallet className="h-5 w-5" />} />
      </div>

      {events.some((e) => e.revenue > 0) && (
        <section className="t-rise mt-6 rounded-[20px] bg-white p-5 shadow-soft" style={{ '--i': 5 } as React.CSSProperties}>
          <h2 className="mb-4 flex items-center gap-2 font-extrabold">
            <BarChart3 aria-hidden className="h-4 w-4 text-coral-deep" /> Top events by revenue
          </h2>
          <BarChart
            label="Top events by revenue"
            format={formatPrice}
            data={[...events]
              .sort((a, b) => b.revenue - a.revenue)
              .slice(0, 5)
              .map((e) => ({ label: e.name, value: e.revenue }))}
          />
        </section>
      )}

      <div className="mt-10 overflow-x-auto">
        <SegmentedTabs<Tab>
          label="Admin sections"
          value={tab}
          onChange={setTab}
          tabs={(['users', 'events', 'bookings'] as const).map((t) => ({
            value: t,
            label: (
              <span className="capitalize">
                {t} <span className="text-ink-soft">({t === 'users' ? users.length : t === 'events' ? events.length : bookings.length})</span>
              </span>
            ),
          }))}
        />
      </div>

      <div key={tab} role="tabpanel" className="t-reveal mt-4 overflow-x-auto rounded-[20px] bg-white shadow-soft">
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
