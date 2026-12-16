import { Card } from './Card';
import { Sparkline } from './Sparkline';

export interface StatTileProps {
  label: string;
  /** Already formatted, e.g. "81%". */
  value: string;
  caption: string;
  trend?: readonly number[];
}

const SIZE = 'min-h-30.5';

export function StatTile({ label, value, caption, trend }: StatTileProps) {
  return (
    <Card className={SIZE}>
      <h2 className="text-xs font-medium tracking-eyebrow text-ink-secondary uppercase">{label}</h2>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="shrink-0 font-display text-2xl leading-tight font-semibold">{value}</p>
        {trend && <Sparkline values={trend} />}
      </div>
      <p className="mt-1.5 text-xs text-ink-secondary">{caption}</p>
    </Card>
  );
}

/** Same size as a StatTile, so the page does not jump when the number arrives. */
export function StatTileSkeleton({ label }: { label: string }) {
  return (
    <Card className={`${SIZE} animate-pulse motion-reduce:animate-none`} role="status" aria-label={label}>
      <div className="h-3 w-20 rounded-sm bg-line-strong" />
      <div className="mt-3 h-7 w-16 rounded-sm bg-line-strong" />
      <div className="mt-3 h-3 w-24 rounded-sm bg-line-strong" />
    </Card>
  );
}
