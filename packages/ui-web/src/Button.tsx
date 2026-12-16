import type { ComponentProps } from 'react';

const VARIANTS = {
  /** The main action on a page. */
  primary: 'bg-linear-to-b from-teal-400 to-teal-500 text-ink-inverse hover:from-teal-300',
  /** Acts on something that needs attention now. */
  urgent: 'bg-linear-to-b from-orange-400 to-orange-500 text-ink-primary hover:from-orange-300',
  secondary: 'border border-line-strong bg-surface-cardHover text-ink-primary hover:border-teal-400',
} as const;

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof VARIANTS;
}

export function Button({ variant = 'secondary', className = '', ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={`cursor-pointer rounded-md px-4 py-2 font-semibold whitespace-nowrap disabled:cursor-default disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  );
}
