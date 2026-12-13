import type { ReactNode } from 'react';

/** A placeholder block; put several inside <SkeletonGroup> so they pulse together. */
export function Bone({ className = '' }: { className?: string }) {
  return <div className={`rounded-xl bg-paper-deep ${className}`} />;
}

/** Pulses its children (Transitions.dev skeleton loader). */
export function SkeletonGroup({ children, className = '', label = 'Loading' }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <div className={`t-skel ${className}`} aria-busy="true" aria-label={label} role="status">
      {children}
    </div>
  );
}

/** Wraps freshly loaded content so it cross-fades in from the skeleton. */
export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`t-reveal ${className}`}>{children}</div>;
}

/** Skeleton shaped like an event card, so the layout doesn't jump on load. */
export function EventCardSkeleton() {
  return (
    <div className="flex gap-4 rounded-[20px] bg-white p-5 shadow-soft">
      <Bone className="h-20 w-14 shrink-0" />
      <div className="flex flex-1 flex-col gap-2.5 pt-1">
        <Bone className="h-3 w-24" />
        <Bone className="h-5 w-3/4" />
        <Bone className="h-3 w-1/2" />
      </div>
      <div className="flex w-28 flex-col items-end gap-2 pt-1">
        <Bone className="h-6 w-20" />
        <Bone className="h-10 w-28 rounded-full" />
      </div>
    </div>
  );
}

/** Skeleton for list rows (bookings, wallet history, tables). */
export function RowSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-[20px] bg-white p-5 shadow-soft">
      <Bone className="h-11 w-11 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-2">
        <Bone className="h-4 w-1/2" />
        <Bone className="h-3 w-1/3" />
      </div>
      <Bone className="h-9 w-24 rounded-full" />
    </div>
  );
}
