import { CATEGORIES, type EventFilters as Filters } from '../api/types';
import { categoryLabel } from '../lib/categories';
import { ChevronDown, Search, X } from 'lucide-react';
import { CategoryIcon } from './ui/CategoryIcon';
import { SegmentedTabs } from './ui/SegmentedTabs';
import type { Category } from '../api/types';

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
        <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft" />
        <input
          type="search"
          aria-label="Search events by name"
          placeholder="Search events…"
          value={value.name ?? ''}
          onChange={set('name')}
          className="field rounded-full py-3.5 pl-12 pr-11 text-base shadow-soft transition-shadow focus:shadow-[0_0_0_4px_rgba(255,90,54,0.12)] [&::-webkit-search-cancel-button]:hidden"
        />
        {value.name && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onChange({ ...value, name: '' })}
            className="t-reveal absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-soft transition hover:bg-ink/5 hover:text-ink"
          >
            <X aria-hidden className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <SegmentedTabs<Category | ''>
          role="group"
          label="Category"
          value={value.category ?? ''}
          onChange={(category) => onChange({ ...value, category })}
          tabs={[
            { value: '', label: 'All' },
            ...CATEGORIES.map((c) => ({
              value: c,
              label: (
                <>
                  <CategoryIcon category={c} className="h-3.5 w-3.5" /> {categoryLabel(c)}
                </>
              ),
            })),
          ]}
        />
      </div>

      <details className="group rounded-[20px] border border-line bg-white/60 transition-colors open:bg-white open:shadow-soft">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold">
          More filters
          <ChevronDown aria-hidden className="h-4 w-4 text-ink-soft transition-transform duration-300 group-open:rotate-180" />
        </summary>
        <div className="t-reveal grid gap-4 border-t border-line p-4 sm:grid-cols-2 lg:grid-cols-5">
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
