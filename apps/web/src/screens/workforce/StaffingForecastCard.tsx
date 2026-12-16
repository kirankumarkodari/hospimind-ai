import { useGetStaffingForecast, type StaffingForecast } from '@hospimind/contracts';
import { formatCount } from '@hospimind/domain';
import { AiBadge, Card, DataTable, SectionHeader, type Column } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

type UnitRow = StaffingForecast['rows'][number];

/** For "All branches" the API sends the branch with the biggest gap, so the title always names it. */
export function StaffingForecastCard({ branch }: { branch: string }) {
  const query = useGetStaffingForecast({ branch }, { query: { placeholderData: keepPreviousData } });
  if (!query.data) return <CardFallback query={query} className="min-h-96" />;

  const { branchName, columns: shifts, rows } = query.data;
  const title = strings.staffing.title(branchName);
  // The shifts come from the API, so the columns are built here and not in a fixed list.
  const columns: Column<UnitRow>[] = [
    { header: strings.staffing.unit, cell: ({ unit }) => unit },
    ...shifts.map(({ label }, index) => ({
      header: label,
      cell: ({ deltas }: UnitRow) => <StaffingPill delta={deltas[index] ?? 0} />,
    })),
  ];
  return (
    <Card className={query.isPlaceholderData ? 'opacity-60' : ''}>
      <SectionHeader
        title={title}
        badge={<AiBadge>{strings.staffing.badge}</AiBadge>}
        aside={strings.staffing.aside}
      />
      {rows.length === 0 ? (
        <p className="mt-4 text-ink-secondary">{strings.staffing.none}</p>
      ) : (
        <div className="mt-2">
          <DataTable caption={title} columns={columns} rows={rows} rowKey={({ unit }) => unit} />
        </div>
      )}
    </Card>
  );
}

/** Below zero is short, above zero is extra. The bigger the gap, the stronger the orange. */
function StaffingPill({ delta }: { delta: number }) {
  const { short, extra, ok } = strings.staffing;
  if (delta < 0) return <Pill tone={shortTone(-delta)}>{short(formatCount(-delta))}</Pill>;
  if (delta > 0) return <Pill tone="bg-blue-900 text-blue-300">{extra(formatCount(delta))}</Pill>;
  return <Pill tone="bg-teal-900 text-teal-300">{ok}</Pill>;
}

function shortTone(missing: number): string {
  if (missing >= 3) return 'bg-orange-700/65 text-orange-300';
  return missing === 2 ? 'bg-orange-700/50 text-orange-300' : 'bg-orange-700/35 text-orange-300';
}

function Pill({ tone, children }: { tone: string; children: string }) {
  return (
    <span className={`inline-block min-w-19 rounded-sm px-2 py-1 text-center font-semibold ${tone}`}>
      {children}
    </span>
  );
}
