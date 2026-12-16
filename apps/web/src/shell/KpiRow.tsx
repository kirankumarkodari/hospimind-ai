import type { Kpi } from '@hospimind/contracts';
import { formatKpi } from '@hospimind/domain';
import { StatTile, StatTileSkeleton } from '@hospimind/ui-web';
import { strings } from '../strings';

const GRID = 'grid grid-cols-2 gap-3.5 lg:grid-cols-3';

export interface KpiRowProps {
  /** Names the row for screen readers, when a screen has more than one. */
  label?: string;
  /** Not given yet: grey tiles are drawn instead. */
  kpis: readonly Kpi[] | undefined;
  /** How many grey tiles to draw while loading. */
  count: number;
  /** Puts all tiles in one row on wide windows, e.g. "min-[88rem]:grid-cols-5". */
  className: string;
  /** The numbers belong to the previous branch while the next one loads. */
  stale?: boolean;
}

/** The row of key numbers at the top of a screen. */
export function KpiRow({ label = strings.keyNumbers, kpis, count, className, stale = false }: KpiRowProps) {
  if (!kpis) {
    return (
      <div className={`${GRID} ${className}`} role="status" aria-label={strings.loading}>
        {Array.from({ length: count }, (_, index) => (
          <StatTileSkeleton key={index} />
        ))}
      </div>
    );
  }
  return (
    <section aria-label={label} className={`${GRID} ${className} ${stale ? 'opacity-60' : ''}`}>
      {kpis.map((kpi) => (
        <StatTile
          key={kpi.id}
          label={kpi.ai ? strings.aiLabel(kpi.label) : kpi.label}
          value={formatKpi(kpi)}
          caption={kpi.caption}
          trend={kpi.trend}
          tone={kpi.tone}
        />
      ))}
    </section>
  );
}
