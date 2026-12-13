import type { PointerEvent } from 'react';

/**
 * Pointer handler that feeds the cursor position into --spot-x / --spot-y,
 * which `.spotlight` (index.css) turns into a soft glow that follows the
 * cursor across a card, in the spirit of Osmo's cursor-reactive surfaces.
 */
export function trackSpotlight(e: PointerEvent<HTMLElement>): void {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
}
