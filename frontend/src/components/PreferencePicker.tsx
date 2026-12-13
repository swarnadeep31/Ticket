import { CATEGORIES, type Category, type Preferences } from '../api/types';
import { categoryLabel } from '../lib/categories';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { CategoryIcon } from './ui/CategoryIcon';
import { play } from '../lib/sounds';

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
              onClick={() => {
                play('tick');
                cycle(category);
              }}
              aria-label={`${label} (${choice === 'neutral' ? 'no preference' : choice})`}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition active:scale-95 ${
                choice === 'liked'
                  ? 'border-mint bg-mint text-white'
                  : choice === 'disliked'
                    ? 'border-line bg-paper-deep text-ink-soft line-through'
                    : 'border-line bg-white hover:border-ink/40'
              }`}
            >
              {choice === 'liked' ? (
                <ThumbsUp aria-hidden className="h-3.5 w-3.5" />
              ) : choice === 'disliked' ? (
                <ThumbsDown aria-hidden className="h-3.5 w-3.5" />
              ) : (
                <CategoryIcon category={category} className="h-3.5 w-3.5" />
              )}
              {label}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-ink-soft">Tap once to like, twice to dislike, again to clear.</p>
    </div>
  );
}
