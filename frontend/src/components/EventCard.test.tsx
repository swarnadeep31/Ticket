import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from './EventCard';
import { makeEvent, NOW } from '../test/fixtures';

describe('EventCard', () => {
  it('shows the key event details', () => {
    render(<EventCard event={makeEvent()} now={NOW} onBook={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('Madison Arena')).toBeInTheDocument();
    expect(screen.getByText('ROCK-2030')).toBeInTheDocument();
    expect(screen.getByText(/49\.99/)).toBeInTheDocument();
    expect(screen.getByText(/10 seats left/i)).toBeInTheDocument();
  });

  it('calls onBook when Book is clicked', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} now={NOW} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: /book/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables booking when the event is sold out', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} now={NOW} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables booking when the event has already started', () => {
    render(<EventCard event={makeEvent({ startsAt: '2029-12-31T00:00:00.000Z' })} now={NOW} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled();
  });

  it('shows admin actions only to admins', async () => {
    const onEdit = vi.fn();
    const { rerender } = render(<EventCard event={makeEvent()} now={NOW} onBook={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();

    rerender(
      <EventCard event={makeEvent()} now={NOW} onBook={vi.fn()} admin={{ onEdit, onDelete: vi.fn(), onAddSeats: vi.fn() }} />,
    );
    await userEvent.click(screen.getByRole('button', { name: /edit/i }));

    expect(onEdit).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
  });
});
