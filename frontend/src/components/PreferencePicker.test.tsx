import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PreferencePicker } from './PreferencePicker';

describe('PreferencePicker', () => {
  it('cycles a category through like, dislike and no preference', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<PreferencePicker value={{ likes: [], dislikes: [] }} onChange={onChange} />);

    await userEvent.click(screen.getByRole('button', { name: /concert/i }));
    expect(onChange).toHaveBeenLastCalledWith({ likes: ['concert'], dislikes: [] });

    rerender(<PreferencePicker value={{ likes: ['concert'], dislikes: [] }} onChange={onChange} />);
    expect(screen.getByRole('button', { name: /concert/i })).toHaveAccessibleName(/liked/i);
    await userEvent.click(screen.getByRole('button', { name: /concert/i }));
    expect(onChange).toHaveBeenLastCalledWith({ likes: [], dislikes: ['concert'] });

    rerender(<PreferencePicker value={{ likes: [], dislikes: ['concert'] }} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: /concert/i }));
    expect(onChange).toHaveBeenLastCalledWith({ likes: [], dislikes: [] });
  });
});
