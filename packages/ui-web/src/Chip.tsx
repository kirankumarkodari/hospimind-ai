import type { ComponentProps } from 'react';

export interface ChipProps extends ComponentProps<'button'> {
  selected: boolean;
}

/** One choice in a row of filters. Put the row in an element with role="group" and a label. */
export function Chip({ selected, className = '', ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`cursor-pointer rounded-pill border px-4 py-2 font-semibold whitespace-nowrap tabular-nums ${
        selected
          ? 'border-teal-400 bg-linear-to-b from-teal-400 to-teal-500 text-ink-inverse'
          : 'border-line-strong bg-surface-cardHover text-ink-primary hover:border-teal-400'
      } ${className}`}
      {...rest}
    />
  );
}
