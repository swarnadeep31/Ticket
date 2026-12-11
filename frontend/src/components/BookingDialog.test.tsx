import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookingDialog } from './BookingDialog';
import { makeEvent } from '../test/fixtures';

describe('BookingDialog', () => {
  const setup = (seatsAvailable = 3, onConfirm = vi.fn().mockResolvedValue(undefined)) => {
    render(<BookingDialog event={makeEvent({ seatsAvailable, ticketPrice: 20 })} onConfirm={onConfirm} onClose={vi.fn()} />);
    return { onConfirm };
  };

  it('starts at one ticket and shows the running total', async () => {
    setup();
    expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(1);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('20.00');

    await userEvent.click(screen.getByRole('button', { name: /add a ticket/i }));

    expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(2);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('40.00');
  });

  it('does not allow going above the seats available or below one', async () => {
    setup(2);
    const more = screen.getByRole('button', { name: /add a ticket/i });
    const less = screen.getByRole('button', { name: /remove a ticket/i });

    expect(less).toBeDisabled();
    await userEvent.click(more);
    expect(more).toBeDisabled();
  });

  it('flags typed values outside the allowed range and blocks submission', async () => {
    const { onConfirm } = setup(3);
    const input = screen.getByLabelText(/number of tickets/i);

    await userEvent.clear(input);
    await userEvent.type(input, '7');

    expect(screen.getByRole('alert')).toHaveTextContent(/between 1 and 3/i);
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('confirms with the chosen ticket count', async () => {
    const { onConfirm } = setup(5);
    await userEvent.click(screen.getByRole('button', { name: /add a ticket/i }));
    await userEvent.click(screen.getByRole('button', { name: /add a ticket/i }));

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(onConfirm).toHaveBeenCalledWith(3);
  });

  it('shows the server error if booking fails', async () => {
    setup(5, vi.fn().mockRejectedValue(new Error('This event is sold out')));

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This event is sold out');
  });
});
