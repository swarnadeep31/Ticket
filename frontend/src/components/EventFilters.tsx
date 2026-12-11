import { CATEGORIES, type EventFilters as Filters } from '../api/types';
import { CATEGORY_STYLE, categoryLabel } from '../lib/categories';

interface EventFiltersProps {
  value: Filters;
  onChange: (next: Filters) => void;
}

/** Search box, category chips and an expandable panel for venue, dates and price. */
export function EventFilters({ value, onChange }: EventFiltersProps) {
  const set = (key: keyof Filters) => (e: { target: { value: string } }) => onChange({ ...value, [key]: e.target.value });
  const activeCount = Object.values(value).filter(Boolean).length;

  return (
    <section aria-label="Search and filter events" className="space-y-4">
      <div className="relative">
        <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <circle cx="9" cy="9" r="6" />
          <path d="M14 14l4 4" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          aria-label="Search events by name"
          placeholder="Search events…"
          value={value.name ?? ''}
          onChange={set('name')}
          className="field rounded-full py-3.5 pl-12 text-base shadow-sm"
        />
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Category">
        <Chip active={!value.category} onClick={() => onChange({ ...value, category: '' })}>All</Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c} active={value.category === c} onClick={() => onChange({ ...value, category: value.category === c ? '' : c })}>
            <span aria-hidden>{CATEGORY_STYLE[c].glyph}</span> {categoryLabel(c)}
          </Chip>
        ))}
      </div>

      <details className="group rounded-2xl border border-line bg-white/60 open:bg-white">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold">
          More filters
          <span className="text-ink-soft group-open:rotate-180 transition" aria-hidden>▾</span>
        </summary>
        <div className="grid gap-4 border-t border-line p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-1">
            <label className="label" htmlFor="f-venue">Venue</label>
            <input id="f-venue" className="field" placeholder="Any venue" value={value.venue ?? ''} onChange={set('venue')} />
          </div>
          <div>
            <label className="label" htmlFor="f-from">From</label>
            <input id="f-from" type="date" className="field" value={value.from ?? ''} onChange={set('from')} />
          </div>
          <div>
            <label className="label" htmlFor="f-to">To</label>
            <input id="f-to" type="date" className="field" value={value.to ?? ''} onChange={set('to')} />
          </div>
          <div>
            <label className="label" htmlFor="f-min">Min price</label>
            <input id="f-min" type="number" min="0" className="field" placeholder="$0" value={value.minPrice ?? ''} onChange={set('minPrice')} />
          </div>
          <div>
            <label className="label" htmlFor="f-max">Max price</label>
            <input id="f-max" type="number" min="0" className="field" placeholder="Any" value={value.maxPrice ?? ''} onChange={set('maxPrice')} />
          </div>
        </div>
      </details>

      {activeCount > 0 && (
        <button type="button" onClick={() => onChange({})} className="text-sm font-semibold text-coral-deep underline-offset-4 hover:underline">
          Clear {activeCount} filter{activeCount > 1 ? 's' : ''}
        </button>
      )}
    </section>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
        active ? 'bg-ink text-paper' : 'border border-line bg-white hover:border-ink/40'
      }`}
    >
      {children}
    </button>
  );
}
