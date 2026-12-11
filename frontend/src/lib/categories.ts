import type { Category } from '../api/types';

/** Visual identity per category: chip colours and an emoji glyph. */
export const CATEGORY_STYLE: Record<Category, { chip: string; band: string; glyph: string }> = {
  concert: { chip: 'bg-coral/15 text-coral-deep', band: 'bg-coral', glyph: '🎸' },
  conference: { chip: 'bg-plum/12 text-plum', band: 'bg-plum', glyph: '🎤' },
  sports: { chip: 'bg-mint/15 text-mint', band: 'bg-mint', glyph: '🏟️' },
  theatre: { chip: 'bg-amber-500/15 text-amber-700', band: 'bg-amber-500', glyph: '🎭' },
  comedy: { chip: 'bg-pink-500/15 text-pink-700', band: 'bg-pink-500', glyph: '😂' },
  festival: { chip: 'bg-sky-500/15 text-sky-700', band: 'bg-sky-500', glyph: '🎪' },
  other: { chip: 'bg-ink/10 text-ink-soft', band: 'bg-ink', glyph: '🎟️' },
};

export const categoryLabel = (category: Category) => category.charAt(0).toUpperCase() + category.slice(1);
