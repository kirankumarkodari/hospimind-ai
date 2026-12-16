import type { ComponentProps } from 'react';

const VARIANTS = {
  plain: 'border-line-strong from-surface-cardHover to-surface-raised bg-linear-to-b',
  /** Same card with an orange edge: the number inside needs attention. */
  warning: 'border-line-ai from-surface-cardHover to-surface-raised bg-linear-to-b',
  /** Warm glow for AI-written content. */
  ai: 'border-line-ai from-orange-900 to-surface-ai to-60% bg-linear-to-br',
} as const;

const PADDING = { tile: 'p-4.5', panel: 'p-5.5' } as const;

export interface CardProps extends ComponentProps<'section'> {
  variant?: keyof typeof VARIANTS;
  padding?: keyof typeof PADDING;
}

export function Card({ variant = 'plain', padding = 'panel', className = '', ...rest }: CardProps) {
  return (
    <section
      className={`min-w-0 rounded-xl border ${VARIANTS[variant]} ${PADDING[padding]} ${className}`}
      {...rest}
    />
  );
}
