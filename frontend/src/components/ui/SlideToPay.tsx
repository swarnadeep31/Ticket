import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { useRef, useState } from 'react';

interface SlideToPayProps {
  /** Shown on the track, e.g. "Slide to pay $118.00". */
  label: string;
  /** Accessible name of the handle. */
  ariaLabel: string;
  disabled?: boolean;
  /** Resolves when paid; rejecting slides the handle home again. */
  onConfirm: () => Promise<unknown> | void;
}

const HANDLE = 48;
const PAD = 4;

/**
 * Slide-to-confirm payment, adapted from Bencho's "Slide to confirm" block:
 * the handle follows the pointer and commits only at the very end of the
 * track (so a knock can't pay), then turns into a check. Clicking the handle
 * or pressing Enter/Space slides it across for you, keeping it keyboard and
 * screen-reader friendly.
 */
export function SlideToPay({ label, ariaLabel, disabled = false, onConfirm }: SlideToPayProps) {
  const reduceMotion = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const [state, setState] = useState<'idle' | 'paying' | 'done'>('idle');
  const x = useMotionValue(0);
  const fillWidth = useTransform(x, (v) => v + HANDLE + PAD * 2);
  const labelOpacity = useTransform(x, [0, 120], [1, 0]);

  const travel = () => Math.max(0, (track.current?.clientWidth ?? 0) - HANDLE - PAD * 2);
  const settle = (to: number) =>
    reduceMotion ? x.set(to) : animate(x, to, { type: 'spring', stiffness: 520, damping: 2 * Math.sqrt(520 * 0.9), mass: 0.9 });

  const commit = async () => {
    if (state !== 'idle' || disabled) return;
    setState('paying');
    settle(travel());
    try {
      await onConfirm();
      setState('done');
    } catch {
      setState('idle');
      settle(0);
    }
  };

  return (
    <div
      ref={track}
      className={`relative h-14 select-none overflow-hidden rounded-full bg-ink ${disabled ? 'opacity-40' : ''}`}
    >
      <motion.div aria-hidden className="absolute inset-y-0 left-0 rounded-full bg-coral" style={{ width: fillWidth }} />
      <motion.span
        aria-hidden
        style={{ opacity: labelOpacity }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center pl-10 text-sm font-bold text-paper"
      >
        {label}
      </motion.span>
      <motion.button
        type="button"
        aria-label={ariaLabel}
        disabled={disabled || state !== 'idle'}
        drag={disabled || state !== 'idle' ? false : 'x'}
        dragConstraints={track}
        dragElastic={0}
        dragMomentum={false}
        onDragStart={() => {
          dragged.current = true;
        }}
        onDragEnd={() => {
          // Only the end of the track commits; anything short of it springs home.
          if (x.get() >= travel() - 2) void commit();
          else settle(0);
        }}
        onClick={() => {
          if (dragged.current) {
            dragged.current = false;
            return;
          }
          void commit();
        }}
        style={{ x, width: HANDLE, height: HANDLE, top: PAD, left: PAD }}
        whileHover={disabled ? undefined : { scale: 1.04 }}
        whileTap={disabled ? undefined : { scale: 0.96 }}
        className="absolute flex cursor-grab items-center justify-center rounded-full bg-paper text-ink shadow-md active:cursor-grabbing disabled:cursor-not-allowed"
      >
        {state === 'done' ? (
          <Check className="h-5 w-5 text-mint" strokeWidth={3} />
        ) : state === 'paying' ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <ArrowRight className="h-5 w-5" strokeWidth={2.5} />
        )}
      </motion.button>
    </div>
  );
}
