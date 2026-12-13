import type { ReactNode } from 'react';
import { AnimatedNumber } from './AnimatedNumber';
import { trackSpotlight } from './Spotlight';

interface StatWidgetProps {
  id: string;
  label: string;
  value: number;
  format?: (value: number) => string;
  icon: ReactNode;
  note?: ReactNode;
  index?: number;
}

/** Dashboard stat card: icon in a soft circle, label and value (Horizon UI's Widget pattern). */
export function StatWidget({ id, label, value, format, icon, note, index = 0 }: StatWidgetProps) {
  return (
    <div
      onPointerMove={trackSpotlight}
      className="spotlight t-rise flex items-center gap-4 rounded-[20px] bg-white p-4 shadow-soft"
      style={{ '--i': index } as React.CSSProperties}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-paper text-coral-deep">{icon}</span>
      <dl className="min-w-0">
        <dt className="text-xs font-semibold text-ink-soft">{label}</dt>
        <dd data-testid={`stat-${id}`} className="text-2xl font-extrabold leading-tight">
          <AnimatedNumber value={value} format={format} />
        </dd>
        {note && <dd className="truncate text-xs text-ink-soft">{note}</dd>}
      </dl>
    </div>
  );
}
