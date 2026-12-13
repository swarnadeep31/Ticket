import { motion } from 'motion/react';
import { EASE_OUT } from '../../lib/motion';

interface BarDatum {
  label: string;
  value: number;
}

/** Horizontal bars that grow in, for "top events" style summaries. */
export function BarChart({ data, format = String, label }: { data: BarDatum[]; format?: (v: number) => string; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul aria-label={label} className="space-y-3">
      {data.map((d, i) => (
        <li key={d.label} className="text-sm">
          <div className="mb-1 flex justify-between gap-3">
            <span className="truncate font-semibold">{d.label}</span>
            <span className="shrink-0 tabular-nums text-ink-soft">{format(d.value)}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-paper-deep">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-coral to-plum"
              initial={{ width: 0 }}
              animate={{ width: `${(d.value / max) * 100}%` }}
              transition={{ duration: 0.8, ease: EASE_OUT, delay: i * 0.06 }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
