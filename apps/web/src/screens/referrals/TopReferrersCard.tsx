import { useGetTopReferrers, type Referrer } from '@hospimind/contracts';
import { formatCount, formatLakhCrore, formatPercent } from '@hospimind/domain';
import { Card, DataTable, SectionHeader, type Column } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';
import { useCan } from '../../useCan';

const { columns, trend: trendText } = strings.referrers;

const REVENUE: Column<Referrer> = {
  header: columns.revenue,
  cell: ({ revenuePaise }) => <span className="font-semibold">{formatLakhCrore(revenuePaise)}</span>,
};

const COLUMNS: readonly Column<Referrer>[] = [
  { header: columns.referrer, cell: ({ name }) => name },
  {
    header: columns.typeArea,
    cell: ({ type, area }) => (
      // May wrap on smaller laptops, so the last column still fits.
      <span className="block min-w-22 text-xs whitespace-normal text-ink-secondary">
        {strings.referrers.typeArea(type, area)}
      </span>
    ),
  },
  { header: columns.referrals, cell: ({ referrals }) => formatCount(referrals) },
  { header: columns.admitted, cell: ({ admitted }) => formatCount(admitted) },
  REVENUE,
  { header: columns.trend, cell: ({ trend }) => <Trend trend={trend} /> },
];

/** Revenue per referrer is only for people who may see revenue: it can read as tracking payments. */
export function TopReferrersCard({ branch }: { branch: string }) {
  const can = useCan();
  const query = useGetTopReferrers({ branch }, { query: { placeholderData: keepPreviousData } });
  if (!query.data) return <CardFallback query={query} className="min-h-96" />;
  return (
    <Card className={query.isPlaceholderData ? 'opacity-60' : ''}>
      <SectionHeader title={strings.referrers.title} aside={strings.referrers.aside} />
      {query.data.length === 0 ? (
        <p className="mt-4 text-ink-secondary">{strings.referrers.none}</p>
      ) : (
        <div className="mt-2">
          <DataTable
            caption={strings.referrers.title}
            columns={can('revenue.view', branch) ? COLUMNS : COLUMNS.filter((column) => column !== REVENUE)}
            rows={query.data}
            rowKey={({ id }) => id}
          />
        </div>
      )}
    </Card>
  );
}

/** "▲ 22%", "▼ 15%", "same" or "new". */
function Trend({ trend: { direction, pct } }: { trend: Referrer['trend'] }) {
  if (direction === 'flat') return <span className="text-ink-secondary">{trendText.flat}</span>;
  if (direction === 'new') return <span className="font-semibold text-teal-300">{trendText.new}</span>;
  const { text, words } = trendText[direction];
  return (
    <span className={`font-semibold ${direction === 'up' ? 'text-teal-300' : 'text-orange-300'}`}>
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">{words}</span>
      {pct !== undefined && ` ${formatPercent(pct)}`}
    </span>
  );
}
