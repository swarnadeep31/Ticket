import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminPage } from './AdminPage';
import { mockFetch } from '../test/mockFetch';
import { renderSignedIn } from '../test/renderWithProviders';
import { makeEvent } from '../test/fixtures';

const overview = {
  users: { total: 3, user: 1, owner: 1, admin: 1 },
  events: { total: 4, upcoming: 3, past: 1 },
  bookings: { confirmed: 9, cancelled: 2 },
  ticketsSold: 21,
  revenue: 840.5,
  walletBalances: 1200,
};
const users = [
  { id: 1, name: 'Alice Doe', email: 'alice@example.com', role: 'admin', walletBalance: 0, bookings: 0, eventsHosted: 0, createdAt: '2030-01-01T00:00:00.000Z' },
  { id: 2, name: 'Fran Fan', email: 'fran@example.com', role: 'user', walletBalance: 42, bookings: 3, eventsHosted: 0, createdAt: '2030-01-02T00:00:00.000Z' },
];

const routes = (extra: Parameters<typeof mockFetch>[0] = {}) =>
  mockFetch({
    'GET /api/admin/overview': () => ({ body: overview }),
    'GET /api/admin/users': () => ({ body: users }),
    'GET /api/admin/events': () => ({ body: [{ ...makeEvent({ name: 'Harbour Jam' }), ownerName: 'Hana Host', ticketsSold: 4, revenue: 80, ticketsCheckedIn: 0 }] }),
    'GET /api/admin/bookings': () => ({
      body: [{ id: 9, ticketCode: 'STB-AAAA-BBBB', tickets: 2, totalPrice: 40, status: 'confirmed', bookedAt: '2030-01-03T00:00:00.000Z', checkedInAt: null, user: { id: 2, name: 'Fran Fan', email: 'fran@example.com' }, event: { id: 1, code: 'ROCK', name: 'Rock Night', startsAt: '2030-03-01T19:00:00.000Z' } }],
    }),
    ...extra,
  });

describe('AdminPage', () => {
  it('summarises the site', async () => {
    routes();
    renderSignedIn(<AdminPage />, 'admin');

    expect(await screen.findByTestId('stat-revenue')).toHaveTextContent('$840.50');
    expect(screen.getByTestId('stat-users')).toHaveTextContent('3');
    expect(screen.getByTestId('stat-tickets')).toHaveTextContent('21');
  });

  it('changes a user role', async () => {
    const fetchMock = routes({ 'PATCH /api/admin/users/2': () => ({ body: { ...users[1], role: 'owner' } }) });
    renderSignedIn(<AdminPage />, 'admin');

    const row = (await screen.findByText('fran@example.com')).closest('tr')!;
    await userEvent.selectOptions(within(row).getByLabelText(/role for fran fan/i), 'owner');

    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')!;
    expect(JSON.parse(patch[1]!.body as string)).toEqual({ role: 'owner' });
    expect(within(screen.getByText('alice@example.com').closest('tr')!).getByLabelText(/role for alice doe/i)).toBeDisabled();
  });

  it('deletes a user after confirmation', async () => {
    const fetchMock = routes({ 'DELETE /api/admin/users/2': () => ({ status: 204 }) });
    renderSignedIn(<AdminPage />, 'admin');

    const row = (await screen.findByText('fran@example.com')).closest('tr')!;
    await userEvent.click(within(row).getByRole('button', { name: /delete/i }));
    await userEvent.click(screen.getByRole('button', { name: /delete account/i }));

    expect(fetchMock.mock.calls.some(([url, init]) => String(url).endsWith('/api/admin/users/2') && init?.method === 'DELETE')).toBe(true);
    expect(await screen.findByText('alice@example.com')).toBeInTheDocument();
    expect(screen.queryByText('fran@example.com')).not.toBeInTheDocument();
  });

  it('shows every event and booking', async () => {
    routes();
    renderSignedIn(<AdminPage />, 'admin');

    await userEvent.click(await screen.findByRole('tab', { name: /events/i }));
    const panel = screen.getByRole('tabpanel');
    expect(within(panel).getByText('Harbour Jam')).toBeInTheDocument();
    expect(within(panel).getByText('Hana Host')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: /top events by revenue/i })).toHaveTextContent('Harbour Jam');

    await userEvent.click(screen.getByRole('tab', { name: /bookings/i }));
    expect(await screen.findByText('STB-AAAA-BBBB')).toBeInTheDocument();
  });
});
