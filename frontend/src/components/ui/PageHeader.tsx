import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  actions?: ReactNode;
}

/** Page title block whose lines rise in with a short stagger (Transitions.dev texts reveal). */
export function PageHeader({ title, subtitle, eyebrow, actions }: PageHeaderProps) {
  return (
    <section className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="t-rise text-sm font-semibold text-coral-deep" style={{ '--i': 0 } as React.CSSProperties}>
            {eyebrow}
          </p>
        )}
        <h1 className="t-rise mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl" style={{ '--i': 1 } as React.CSSProperties}>
          {title}
        </h1>
        {subtitle && (
          <p className="t-rise mt-2 text-ink-soft" style={{ '--i': 2 } as React.CSSProperties}>
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="t-rise flex flex-wrap gap-2" style={{ '--i': 3 } as React.CSSProperties}>
          {actions}
        </div>
      )}
    </section>
  );
}
