import { motion } from 'motion/react';
import { useId, type ReactNode } from 'react';
import { SPRING_LAYOUT } from '../../lib/motion';
import { play } from '../../lib/sounds';

interface Tab<T extends string> {
  value: T;
  label: ReactNode;
}

interface SegmentedTabsProps<T extends string> {
  tabs: Tab<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  /** Render as tabs (with tabpanels) or as a pressed-button filter group. */
  role?: 'tablist' | 'group';
  className?: string;
}

/**
 * A segmented control whose highlight pill glides to the active option
 * (Transitions.dev "tabs sliding", built with a shared-layout pill).
 */
export function SegmentedTabs<T extends string>({ tabs, value, onChange, label, role = 'tablist', className = '' }: SegmentedTabsProps<T>) {
  const pillId = useId();
  const isTabs = role === 'tablist';

  return (
    <div role={role} aria-label={label} className={`inline-flex gap-1 rounded-full bg-paper-deep p-1 ${className}`}>
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role={isTabs ? 'tab' : undefined}
            aria-selected={isTabs ? active : undefined}
            aria-pressed={isTabs ? undefined : active}
            onClick={() => {
              if (!active) play('tick');
              onChange(tab.value);
            }}
            className={`relative shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition-colors duration-200 ${
              active ? 'text-ink' : 'text-ink-soft hover:text-ink'
            }`}
          >
            {active && (
              <motion.span
                layoutId={pillId}
                transition={SPRING_LAYOUT}
                className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(27,26,23,0.12)]"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
