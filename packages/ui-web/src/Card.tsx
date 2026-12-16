import type { ComponentProps } from 'react';

export function Card({ className = '', ...rest }: ComponentProps<'section'>) {
  return (
    <section
      className={`rounded-xl border border-line-strong bg-linear-to-b from-surface-cardHover to-surface-card p-4.5 ${className}`}
      {...rest}
    />
  );
}
