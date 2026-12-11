import { CATEGORIES, type Category, type Preferences } from '../api/types';
import { CATEGORY_STYLE, categoryLabel } from '../lib/categories';

type Choice = 'neutral' | 'liked' | 'disliked';

const NEXT: Record<Choice, Choice> = { neutral: 'liked', liked: 'disliked', disliked: 'neutral' };

/**
 * One chip per category. Tapping cycles it: no preference → 👍 like → 👎 dislike.
 * Likes shape "Picked for you"; dislikes are kept out of it.
 */
export function PreferencePicker({ value, onChange }: { value: Preferences; onChange: (next: Preferences) => void }) {
  const choiceOf = (c: Category): Choice =>
    value.likes.includes(c) ? 'liked' : value.dislikes.includes(c) ? 'disliked' : 'neutral';

  const cycle = (category: Category) => {
    const next = NEXT[choiceOf(category)];
    const likes = value.likes.filter((c) => c !== category);
    const dislikes = value.dislikes.filter((c) => c !== category);
    onChange({
      likes: next === 'liked' ? [...likes, category] : likes,
      dislikes: next === 'disliked' ? [...dislikes, category] : dislikes,
    });
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Event preferences">
        {CATEGORIES.map((category) => {
          const choice = choiceOf(category);
          const label = categoryLabel(category);
          return (
            <button
              key={category}
              type="button"
              onClick={() => cycle(category)}
              aria-label={`${label} (${choice === 'neutral' ? 'no preference' : choice})`}
              className={`rounded-full border px-3.5 py-2 text-sm font-semibold transition ${
                choice === 'liked'
                  ? 'border-mint bg-mint text-white'
                  : choice === 'disliked'
                    ? 'border-line bg-paper-deep text-ink-soft line-through'
                    : 'border-line bg-white hover:border-ink/40'
              }`}
            >
              <span aria-hidden>{choice === 'liked' ? '👍 ' : choice === 'disliked' ? '👎 ' : `${CATEGORY_STYLE[category].glyph} `}</span>
              {label}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-ink-soft">Tap once to like, twice to dislike, again to clear.</p>
    </div>
  );
}
