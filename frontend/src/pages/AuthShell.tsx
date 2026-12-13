import type { CSSProperties, ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Logo } from '../components/Layout';
import { AmbientBackground } from '../components/ui/AmbientBackground';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import type { Category } from '../api/types';

const FLOATING: Category[] = ['concert', 'theatre', 'sports', 'conference', 'festival'];
const rise = (i: number) => ({ '--i': i }) as CSSProperties;

/** Split-screen frame shared by the login and register pages. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-paper lg:flex lg:flex-col lg:justify-between">
        <AmbientBackground />
        <div className="relative">
          <Logo />
        </div>
        <div className="relative">
          <p className="text-6xl font-extrabold leading-[0.95] tracking-tight">
            <span className="t-rise block" style={rise(0)}>Your next</span>
            <span className="t-rise block text-coral" style={rise(1)}>front row</span>
            <span className="t-rise block" style={rise(2)}>starts here.</span>
          </p>
          <p className="t-rise mt-6 max-w-sm text-paper/70" style={rise(3)}>
            Concerts, conferences, derbies and opening nights. Find it, pick your seats, keep the stub.
          </p>
        </div>
        <div className="relative flex gap-3" aria-hidden>
          {FLOATING.map((category, i) => (
            <motion.span
              key={category}
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-paper/10 backdrop-blur"
              initial={{ rotate: (i - 2) * 6 }}
              animate={reduceMotion ? undefined : { y: [0, -6, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: i * 0.35 }}
            >
              <CategoryIcon category={category} className="h-6 w-6 text-paper" />
            </motion.span>
          ))}
        </div>
      </aside>

      <main className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <Logo />
          </div>
          <h1 className="t-rise text-4xl font-extrabold tracking-tight" style={rise(0)}>{title}</h1>
          <p className="t-rise mt-2 text-ink-soft" style={rise(1)}>{subtitle}</p>
          <div className="t-rise mt-8" style={rise(2)}>{children}</div>
        </div>
      </main>
    </div>
  );
}
