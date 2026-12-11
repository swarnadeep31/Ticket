import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WaitlistDialog } from './WaitlistDialog';
import { makeEvent } from '../test/fixtures';

describe('WaitlistDialog', () => {
  it('explains the seat hold and joins with the chosen party size', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<WaitlistDialog event={makeEvent({ seatsAvailable: 0 })} onConfirm={onConfirm} onClose={vi.fn()} />);

    expect(screen.getByText(/held for you for 30 minutes/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /add a person/i }));
    await userEvent.click(screen.getByRole('button', { name: /join the line/i }));

    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('shows the server error', async () => {
    render(
      <WaitlistDialog event={makeEvent({ seatsAvailable: 0 })} onConfirm={vi.fn().mockRejectedValue(new Error('You are already on the waitlist'))} onClose={vi.fn()} />,
    );
    await userEvent.click(screen.getByRole('button', { name: /join the line/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already on the waitlist/i);
  });
});
