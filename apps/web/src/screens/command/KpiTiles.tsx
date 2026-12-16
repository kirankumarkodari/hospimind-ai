import { useGetDashboardSummary } from '@hospimind/contracts';
import { formatKpi } from '@hospimind/domain';
import { StatTile, StatTileSkeleton } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

/** Six in a row only from 1408 px: in narrower tiles the money values squeeze out the trend line. */
const GRID = 'grid grid-cols-2 gap-3.5 lg:grid-cols-3 min-[88rem]:grid-cols-6';
const TILE_COUNT = 6;

export function KpiTiles({ branch }: { branch: string }) {
  // Keeps the old numbers, dimmed, while another branch loads, so the page does not flash.
  const query = useGetDashboardSummary({ branch }, { query: { placeholderData: keepPreviousData } });
  if (query.isPending) {
    return (
      <div className={GRID} role="status" aria-label={strings.loading}>
        {Array.from({ length: TILE_COUNT }, (_, index) => (
          <StatTileSkeleton key={index} />
        ))}
      </div>
    );
  }
  if (!query.data) return <CardFallback query={query} />;
  return (
    <section
      aria-label={strings.command.kpis}
      className={`${GRID} ${query.isPlaceholderData ? 'opacity-60' : ''}`}
    >
      {query.data.kpis.map((kpi) => (
        <StatTile
          key={kpi.id}
          label={kpi.label}
          value={formatKpi(kpi)}
          caption={kpi.caption}
          trend={kpi.trend}
          tone={kpi.tone}
        />
      ))}
    </section>
  );
}
