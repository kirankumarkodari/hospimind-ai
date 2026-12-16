const TONES = { good: 'bg-teal-300', caution: 'bg-yellow-400', warning: 'bg-orange-400' } as const;

/** A coloured dot. Colour alone is not enough for everyone, so always put words next to it. */
export function StatusDot({ tone, className = '' }: { tone: keyof typeof TONES; className?: string }) {
  return (
    <span
      className={`inline-block size-2 shrink-0 rounded-pill ${TONES[tone]} ${className}`}
      aria-hidden="true"
    />
  );
}
