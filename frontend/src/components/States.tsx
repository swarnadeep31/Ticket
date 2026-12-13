import type { ReactNode } from 'react';
import { RefreshCw, Ticket } from 'lucide-react';
import { EventCardSkeleton, RowSkeleton, SkeletonGroup } from './ui/Skeleton';

/** Skeletons shaped like event cards (Transitions.dev skeleton loader). */
export function LoadingGrid() {
  return (
    <SkeletonGroup className="grid gap-5 xl:grid-cols-2">
      {Array.from({ length: 4 }, (_, i) => (
        <EventCardSkeleton key={i} />
      ))}
    </SkeletonGroup>
  );
}

/** Skeletons shaped like list rows. */
export function LoadingRows({ rows = 3 }: { rows?: number }) {
  return (
    <SkeletonGroup className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <RowSkeleton key={i} />
      ))}
    </SkeletonGroup>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="t-reveal rounded-[20px] border-2 border-dashed border-line px-6 py-16 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-paper-deep text-ink-soft">
        <Ticket aria-hidden className="h-6 w-6" />
      </span>
      <p className="mt-4 text-lg font-bold">{title}</p>
      {children && <div className="mt-2 text-ink-soft">{children}</div>}
    </div>
  );
}

/** Error notice that shakes once when it appears (Transitions.dev error shake). */
export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="t-shake flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-coral/10 px-4 py-3 text-coral-deep">
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="inline-flex items-center gap-1.5 text-sm font-bold underline-offset-4 hover:underline">
          <RefreshCw aria-hidden className="h-3.5 w-3.5" /> Try again
        </button>
      )}
    </div>
  );
}
