import type { ReactNode } from 'react';

export function Badge({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-block rounded-pill border border-line-strong bg-surface-inset px-2 py-0.5 text-xs text-ink-secondary ${className}`}
    >
      {children}
    </span>
  );
}
