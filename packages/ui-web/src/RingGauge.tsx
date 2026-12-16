const TONES = {
  good: 'text-teal-400',
  caution: 'text-yellow-400',
  warning: 'text-orange-400',
} as const;

export interface RingGaugeProps {
  pct: number;
  tone: keyof typeof TONES;
  /** Written in the middle, already formatted, e.g. "86%". */
  children: string;
}

/** A percentage as a ring that fills clockwise from the top. The text in the middle says the same. */
export function RingGauge({ pct, tone, children }: RingGaugeProps) {
  const ring = { cx: 30, cy: 30, r: 26, fill: 'none', strokeWidth: 6 };
  return (
    <div className={`relative size-15 shrink-0 ${TONES[tone]}`}>
      <svg viewBox="0 0 60 60" className="-rotate-90" aria-hidden="true">
        <circle {...ring} className="stroke-line-strong" />
        {/* pathLength makes the whole circle 100 long, so the dash length is simply the percentage. */}
        <circle {...ring} stroke="currentColor" pathLength={100} strokeDasharray={`${pct} 100`} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-xs font-semibold tabular-nums">
        {children}
      </span>
    </div>
  );
}
