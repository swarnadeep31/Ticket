import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DoorPage } from './DoorPage';
import { mockFetch } from '../test/mockFetch';
import { renderSignedIn } from '../test/renderWithProviders';
import { makeBooking } from '../test/fixtures';

describe('DoorPage', () => {
  it('admits a ticket, names the holder and shows live attendance', async () => {
    const fetchMock = mockFetch({
      'POST /api/check-in': () => ({
        body: { booking: makeBooking({ checkedInAt: '2030-03-01T18:40:00.000Z' }), holder: { name: 'Alice Doe', email: 'alice@example.com' } },
      }),
      'GET /api/events/1/attendance': () => ({
        body: { eventId: 1, bookings: 3, checkedInBookings: 1, ticketsBooked: 7, ticketsCheckedIn: 2 },
      }),
    });
    renderSignedIn(<DoorPage />, 'admin');

    await userEvent.type(screen.getByLabelText(/ticket code/i), 'stb7kq2m9xd');
    await userEvent.click(screen.getByRole('button', { name: /admit/i }));

    expect(await screen.findByText(/admit 2/i)).toBeInTheDocument();
    expect(screen.getByText('Alice Doe')).toBeInTheDocument();
    expect(await screen.findByText(/2 of 7 tickets admitted/i)).toBeInTheDocument();
    const checkInCall = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!;
    expect(JSON.parse(checkInCall[1]!.body as string)).toEqual({ code: 'stb7kq2m9xd' });
    expect(screen.getByLabelText(/ticket code/i)).toHaveValue('');
  });

  it('shows why a ticket was refused, with the first scan in local time', async () => {
    const checkedInAt = '2030-03-01T18:40:00.000Z';
    mockFetch({
      'POST /api/check-in': () => ({
        status: 409,
        body: { error: 'This ticket was already checked in', details: { checkedInAt } },
      }),
    });
    renderSignedIn(<DoorPage />, 'admin');

    await userEvent.type(screen.getByLabelText(/ticket code/i), 'STB-7KQ2-M9XD');
    await userEvent.click(screen.getByRole('button', { name: /admit/i }));

    const localTime = new Date(checkedInAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    expect(await screen.findByRole('alert')).toHaveTextContent(`Already checked in at ${localTime}`);
  });

  it('keeps a log of recent scans', async () => {
    mockFetch({ 'POST /api/check-in': () => ({ status: 404, body: { error: 'No ticket matches this code' } }) });
    renderSignedIn(<DoorPage />, 'admin');

    await userEvent.type(screen.getByLabelText(/ticket code/i), 'STB-2222-2222{enter}');

    expect(await screen.findByRole('list', { name: /recent scans/i })).toHaveTextContent('STB-2222-2222');
  });
});
