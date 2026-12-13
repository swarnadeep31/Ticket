import { motion, useMotionValue, useReducedMotion, useSpring, type HTMLMotionProps } from 'motion/react';
import { forwardRef, type PointerEvent, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { SPRING_PRESS } from '../../lib/motion';

type Variant = 'primary' | 'accent' | 'ghost';

interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: Variant;
  /** Leading icon; slides a touch on hover. */
  icon?: ReactNode;
  /** Shows a spinner and blocks clicks. */
  loading?: boolean;
  /** Pulls gently toward the cursor (for the main call to action). */
  magnetic?: boolean;
  children: ReactNode;
}

const VARIANTS: Record<Variant, string> = {
  primary: 'btn-primary',
  accent: 'btn-accent',
  ghost: 'btn-ghost',
};

/**
 * The app's button: a spring press and lift (motion), Osmo's rolling-text
 * hover (the label rolls up and an identical copy rolls in from below), and
 * an optional magnetic pull. The duplicate label is aria-hidden, so screen
 * readers hear it once. Everything holds still under reduced motion.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', icon, loading = false, magnetic = false, disabled, className = '', children, onPointerMove, onPointerLeave, ...props },
  ref,
) {
  const reduceMotion = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 18 });
  const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 18 });
  const inactive = disabled || loading;
  const rolls = typeof children === 'string' && !reduceMotion;

  const pull = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (!magnetic || reduceMotion || inactive || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * 0.18);
    y.set((e.clientY - (r.top + r.height / 2)) * 0.25);
  };
  const release = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type="button"
      disabled={inactive}
      aria-busy={loading || undefined}
      whileHover={inactive || reduceMotion ? undefined : { y: -1 }}
      whileTap={inactive || reduceMotion ? undefined : { scale: 0.96 }}
      transition={SPRING_PRESS}
      style={magnetic ? { x, y } : undefined}
      onPointerMove={pull}
      onPointerLeave={release}
      className={`group/btn ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
      ) : (
        icon && <span className="inline-flex transition-transform duration-300 group-hover/btn:translate-x-0.5">{icon}</span>
      )}
      {rolls ? (
        <span className="relative inline-flex overflow-x-visible overflow-y-clip">
          <span className="block transition-transform duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/btn:-translate-y-full group-disabled/btn:translate-y-0">
            {children}
          </span>
          <span
            aria-hidden
            className="absolute inset-0 block translate-y-full transition-transform duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/btn:translate-y-0 group-disabled/btn:translate-y-full"
          >
            {children}
          </span>
        </span>
      ) : (
        children
      )}
    </motion.button>
  );
});
