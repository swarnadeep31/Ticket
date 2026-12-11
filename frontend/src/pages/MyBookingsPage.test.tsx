import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { AuthProvider } from '../auth/AuthContext';
import { MyBookingsPage } from './MyBookingsPage';
import { mockFetch } from '../test/mockFetch';
import { makeBooking } from '../test/fixtures';

const renderPage = () =>
  render(
    <AuthProvider>
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>
    </AuthProvider>,
  );

describe('MyBookingsPage', () => {
  beforeEach(() => {
    localStorage.setItem(
      'stubs.session',
      JSON.stringify({ token: 't', user: { id: 1, name: 'Alice', email: 'a@x.com', role: 'user' } }),
    );
  });

  it('lists bookings and offers Cancel only where allowed', async () => {
    mockFetch({
      'GET /api/bookings/me': () => ({
        body: [
          makeBooking({ id: 1, event: { ...makeBooking().event, name: 'Upcoming Gig' } }),
          makeBooking({ id: 2, status: 'cancelled', cancellable: false, event: { ...makeBooking().event, name: 'Cancelled Gig' } }),
          makeBooking({ id: 3, cancellable: false, event: { ...makeBooking().event, name: 'Past Gig' } }),
        ],
      }),
    });
    renderPage();

    const upcoming = (await screen.findByText('Upcoming Gig')).closest('article')!;
    const cancelled = screen.getByText('Cancelled Gig').closest('article')!;
    const past = screen.getByText('Past Gig').closest('article')!;

    expect(within(upcoming).getByRole('button', { name: /cancel booking/i })).toBeInTheDocument();
    expect(within(cancelled).queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    expect(within(cancelled).getByText(/cancelled/i, { selector: '[data-status]' })).toBeInTheDocument();
    expect(within(past).queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it('cancels a booking after confirmation and updates its status', async () => {
    mockFetch({
      'GET /api/bookings/me': () => ({ body: [makeBooking({ id: 7 })] }),
      'POST /api/bookings/7/cancel': () => ({ body: makeBooking({ id: 7, status: 'cancelled', cancellable: false }) }),
    });
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: /cancel booking/i }));
    await userEvent.click(screen.getByRole('button', { name: /yes, cancel/i }));

    expect(await screen.findByText(/cancelled/i, { selector: '[data-status]' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it('shows an empty state when there are no bookings', async () => {
    mockFetch({ 'GET /api/bookings/me': () => ({ body: [] }) });
    renderPage();
    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
  });
});
