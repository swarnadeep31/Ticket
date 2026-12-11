import type { ReactNode } from 'react';
import { Logo } from '../components/Layout';

/** Split-screen frame shared by the login and register pages. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-paper lg:flex lg:flex-col lg:justify-between">
        <Logo />
        <div>
          <p className="text-6xl font-extrabold leading-[0.95] tracking-tight">
            Your next
            <br />
            <span className="text-coral">front row</span>
            <br />
            starts here.
          </p>
          <p className="mt-6 max-w-sm text-paper/70">
            Concerts, conferences, derbies and opening nights. Find it, pick your seats, keep the stub.
          </p>
        </div>
        <div className="flex gap-3" aria-hidden>
          {['🎸', '🎭', '🏟️', '🎤', '🎪'].map((g, i) => (
            <span key={g} className="flex h-14 w-14 items-center justify-center rounded-2xl bg-paper/10 text-2xl" style={{ transform: `rotate(${(i - 2) * 6}deg)` }}>
              {g}
            </span>
          ))}
        </div>
        <div className="absolute -right-24 top-1/3 h-72 w-72 rounded-full bg-coral/30 blur-3xl" aria-hidden />
      </aside>

      <main className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-2 text-ink-soft">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
