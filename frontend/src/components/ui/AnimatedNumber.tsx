import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { EASE_OUT } from '../../lib/motion';

interface AnimatedNumberProps {
  value: number;
  format?: (value: number) => string;
  className?: string;
}

/**
 * Shows a number and tweens to new values when it changes, so balances and
 * stats visibly count rather than jump. The first value renders as-is (no
 * count-up from zero on every page load). Adapted from beUI's AnimatedNumber.
 */
export function AnimatedNumber({ value, format = (v) => String(Math.round(v)), className = '' }: AnimatedNumberProps) {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const previous = useRef(value);

  useEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (from === value) return;
    if (reduceMotion) {
      setDisplay(value);
      return;
    }
    const controls = animate(from, value, {
      duration: 0.7,
      ease: EASE_OUT,
      onUpdate: setDisplay,
      onComplete: () => setDisplay(value),
    });
    return () => controls.stop();
  }, [value, reduceMotion]);

  return <span className={`tabular-nums ${className}`}>{format(display)}</span>;
}
