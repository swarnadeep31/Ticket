import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import { HostPage } from './HostPage';
import { mockFetch } from '../test/mockFetch';
import { renderSignedIn } from '../test/renderWithProviders';
import { makeEvent } from '../test/fixtures';

describe('HostPage', () => {
  it("lists the host's events with sales", async () => {
    mockFetch({
      'GET /api/host/events': () => ({
        body: [{ ...makeEvent({ name: 'Harbour Jam', ownerId: 1, startsAt: '2099-01-01T19:00:00.000Z' }), ownerName: 'Alice Doe', ticketsSold: 3, revenue: 60, ticketsCheckedIn: 1 }],
      }),
    });
    renderSignedIn(<HostPage />, 'owner');

    const list = await screen.findByRole('list', { name: /your events/i });
    expect(within(list).getByText('Harbour Jam')).toBeInTheDocument();
    expect(within(list).getByText('3 sold')).toBeInTheDocument();
    expect(within(list).getByText('$60.00')).toBeInTheDocument();
    expect(screen.getByTestId('stat-host-revenue')).toHaveTextContent('$60.00');
    expect(screen.getByRole('button', { name: /new event/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /door/i })).toHaveAttribute('href', '/door');
  });

  it('invites new hosts to create their first event', async () => {
    mockFetch({ 'GET /api/host/events': () => ({ body: [] }) });
    renderSignedIn(<HostPage />, 'owner');
    expect(await screen.findByText(/no events yet/i)).toBeInTheDocument();
  });
});
