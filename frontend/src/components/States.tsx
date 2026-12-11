import type { ReactNode } from 'react';

export function LoadingGrid() {
  return (
    <div className="grid gap-5 xl:grid-cols-2" aria-busy="true" aria-label="Loading">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-40 animate-pulse rounded-3xl bg-paper-deep" />
      ))}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-line px-6 py-16 text-center">
      <p className="text-4xl" aria-hidden>🎟️</p>
      <p className="mt-3 text-lg font-bold">{title}</p>
      {children && <div className="mt-2 text-ink-soft">{children}</div>}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-coral/10 px-4 py-3 text-coral-deep">
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="text-sm font-bold underline">
          Try again
        </button>
      )}
    </div>
  );
}
