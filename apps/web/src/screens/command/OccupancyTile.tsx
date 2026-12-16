import { useGetDashboardSummary } from '@hospimind/contracts';
import { formatKpi } from '@hospimind/domain';
import { Card, StatTile, StatTileSkeleton } from '@hospimind/ui-web';
import { strings } from '../../strings';

export function OccupancyTile() {
  const { data, isPending, refetch } = useGetDashboardSummary({ branch: 'all' });
  if (isPending) return <StatTileSkeleton label={strings.loading} />;

  const kpi = data?.kpis.find((item) => item.id === 'occupancy');
  if (!kpi) {
    return (
      <Card role="alert">
        <p>{strings.loadFailed}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-2 cursor-pointer font-semibold text-teal-300"
        >
          {strings.tryAgain}
        </button>
      </Card>
    );
  }
  return <StatTile label={kpi.label} value={formatKpi(kpi)} caption={kpi.caption} trend={kpi.trend} />;
}
