import type { Tone } from '@hospimind/tokens';
import { Card } from './Card';
import { Sparkline } from './Sparkline';

export interface StatTileProps {
  label: string;
  /** Already formatted, e.g. "81%". */
  value: string;
  caption: string;
  trend?: readonly number[];
  tone?: Tone;
}

const SIZE = 'min-h-30.5';

export function StatTile({ label, value, caption, trend, tone = 'default' }: StatTileProps) {
  const alert = tone === 'warning';
  return (
    <Card padding="tile" variant={alert ? 'warning' : 'plain'} className={SIZE}>
      <h2
        className={`text-xs font-medium tracking-eyebrow whitespace-nowrap uppercase ${alert ? 'text-orange-300' : 'text-ink-secondary'}`}
      >
        {label}
      </h2>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p
          className={`shrink-0 font-display text-2xl leading-tight font-semibold tabular-nums ${alert ? 'text-orange-300' : ''}`}
        >
          {value}
        </p>
        {trend && <Sparkline values={trend} tone={alert ? 'warning' : 'good'} />}
      </div>
      <p className={`mt-1.5 text-xs ${tone === 'good' ? 'text-teal-300' : 'text-ink-secondary'}`}>
        {caption}
      </p>
    </Card>
  );
}

/** Same size as a StatTile, so the page does not jump when the number arrives. */
export function StatTileSkeleton() {
  return (
    <Card padding="tile" className={`${SIZE} animate-pulse motion-reduce:animate-none`} aria-hidden="true">
      <div className="h-3 w-20 rounded-sm bg-line-strong" />
      <div className="mt-3 h-7 w-16 rounded-sm bg-line-strong" />
      <div className="mt-3 h-3 w-24 rounded-sm bg-line-strong" />
    </Card>
  );
}
