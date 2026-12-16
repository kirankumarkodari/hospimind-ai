import type { ReactNode } from 'react';

const TONES = {
  neutral: 'border-line-strong bg-surface-inset text-ink-secondary',
  grey: 'border-line-strong bg-line-strong text-ink-primary',
  teal: 'border-teal-600 bg-teal-900 text-teal-300',
  blue: 'border-blue-400/60 bg-blue-900 text-blue-300',
  yellow: 'border-yellow-400/40 bg-yellow-900 text-yellow-400',
} as const;

export interface BadgeProps {
  children: ReactNode;
  tone?: keyof typeof TONES;
  className?: string;
}

export function Badge({ children, tone = 'neutral', className = '' }: BadgeProps) {
  return (
    <span className={`inline-block rounded-pill border px-2 py-0.5 text-xs ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}
