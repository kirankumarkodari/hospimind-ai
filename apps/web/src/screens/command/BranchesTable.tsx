import { useGetBranchTable, type BranchRow } from '@hospimind/contracts';
import { formatCount, formatLakhCrore, formatPercent } from '@hospimind/domain';
import { Card, DataTable, ProgressBar, SectionHeader, StatusDot, type Column } from '@hospimind/ui-web';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

const { columns, risk, none, pilot } = strings.branches;
const RISK_TONE = { low: 'good', medium: 'caution', high: 'warning' } as const;
const RISK_TEXT = { low: 'text-teal-300', medium: 'text-yellow-400', high: 'text-orange-400' } as const;

const countOrNone = (value: number | null | undefined): string => (value == null ? none : formatCount(value));

const COLUMNS: readonly Column<BranchRow>[] = [
  {
    header: columns.branch,
    cell: ({ name, isPilot }) => (
      <>
        {name}
        {isPilot && (
          <span className="ml-1.5 rounded-sm border border-teal-600 px-1.5 py-0.5 text-xs text-teal-300 uppercase">
            {pilot}
          </span>
        )}
      </>
    ),
  },
  { header: columns.beds, cell: ({ beds }) => formatCount(beds) },
  {
    header: columns.occupancy,
    cell: ({ occupancyPct, risk: level }) => (
      <div className="flex items-center gap-3">
        <div className="w-24">
          {/* Orange only for high-risk branches, the same rule as the Network health card. */}
          <ProgressBar pct={occupancyPct} tone={level === 'high' ? 'warning' : 'good'} />
        </div>
        {formatPercent(occupancyPct)}
      </div>
    ),
  },
  { header: columns.icuFree, cell: ({ icuFree }) => countOrNone(icuFree) },
  { header: columns.critical, cell: ({ critical }) => formatCount(critical) },
  { header: columns.erWait, cell: ({ erWaiting }) => countOrNone(erWaiting) },
  { header: columns.revenue, cell: ({ revenueTodayPaise }) => formatLakhCrore(revenueTodayPaise) },
  {
    header: columns.risk,
    cell: ({ risk: level }) => (
      <span className={`flex items-center gap-1.5 font-semibold ${RISK_TEXT[level]}`}>
        <StatusDot tone={RISK_TONE[level]} />
        {risk[level]}
      </span>
    ),
  },
  {
    header: columns.reason,
    cell: ({ mainReason }) => (
      <span className="block min-w-28 text-xs whitespace-normal text-ink-secondary">{mainReason}</span>
    ),
  },
];

export function BranchesTable() {
  const query = useGetBranchTable();
  if (!query.data) return <CardFallback query={query} className="min-h-84" />;
  return (
    <Card>
      <SectionHeader title={strings.branches.title} aside={strings.branches.aside} />
      <div className="mt-2">
        <DataTable
          caption={strings.branches.title}
          columns={COLUMNS}
          rows={query.data}
          rowKey={(row) => row.branchId}
        />
      </div>
    </Card>
  );
}
