/** A check that drops in, settles and draws its stroke (Transitions.dev success check). */
export function SuccessCheck({ size = 64, className = '' }: { size?: number; className?: string }) {
  return (
    <span className={`t-success-check ${className}`} aria-hidden>
      <svg width={size} height={size} viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="30" fill="currentColor" opacity="0.14" />
        <circle cx="32" cy="32" r="22" fill="currentColor" />
        <path d="M23 32.5l6 6 12-13" fill="none" stroke="white" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
