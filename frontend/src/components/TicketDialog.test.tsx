import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TicketDialog } from './TicketDialog';
import { makeBooking } from '../test/fixtures';

describe('TicketDialog', () => {
  it('shows the ticket code with a scannable QR code', async () => {
    render(<TicketDialog booking={makeBooking()} onClose={vi.fn()} />);

    expect(screen.getByText('STB-7KQ2-M9XD')).toBeInTheDocument();
    const qr = await screen.findByAltText(/qr code for ticket STB-7KQ2-M9XD/i);
    expect(qr.getAttribute('src')).toMatch(/^data:image\/svg\+xml/);
    expect(screen.getByText(/2 tickets/i)).toBeInTheDocument();
  });

  it('offers to add the event to a calendar', () => {
    render(<TicketDialog booking={makeBooking()} onClose={vi.fn()} />);
    expect(screen.getByRole('button', { name: /add to calendar/i })).toBeInTheDocument();
  });

  it('shows when the ticket was admitted at the door', () => {
    render(<TicketDialog booking={makeBooking({ checkedInAt: '2030-03-01T18:40:00.000Z' })} onClose={vi.fn()} />);
    expect(screen.getByText(/admitted/i)).toBeInTheDocument();
  });

  it('marks cancelled tickets as void', () => {
    render(<TicketDialog booking={makeBooking({ status: 'cancelled', cancellable: false })} onClose={vi.fn()} />);
    expect(screen.getByText(/void/i)).toBeInTheDocument();
  });
});
