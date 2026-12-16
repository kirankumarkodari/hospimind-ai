const TONES = { good: 'bg-teal-400', caution: 'bg-yellow-400', warning: 'bg-orange-400' } as const;

/** Hidden from screen readers: always show the percentage as text beside it. */
export function ProgressBar({ pct, tone }: { pct: number; tone: keyof typeof TONES }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-pill bg-line-strong" aria-hidden="true">
      <div
        className={`h-full rounded-pill ${TONES[tone]}`}
        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
      />
    </div>
  );
}
