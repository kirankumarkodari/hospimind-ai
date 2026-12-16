import { PeriodParameter, useGetPayerSummary, useGetRevenueSummary } from '@hospimind/contracts';
import { addDays, formatDayRange, formatMonthLong, istCalendar } from '@hospimind/domain';
import { Select } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { useNow } from '../../clock';
import { CardFallback } from '../../shell/CardFallback';
import { ExportButton } from '../../shell/ExportButton';
import { KpiRow } from '../../shell/KpiRow';
import { PageHeader } from '../../shell/PageHeader';
import { strings } from '../../strings';
import { ClaimsCard } from './ClaimsCard';
import { LeakageCard } from './LeakageCard';
import { ProjectionCard } from './ProjectionCard';

const PERIODS = Object.values(PeriodParameter);
const PERIOD_OPTIONS = PERIODS.map((value) => ({ value, label: strings.revenue.periods[value] }));

/** The period changes only the key numbers at the top. Everything else is about today or this month. */
export function RevenueScreen() {
  // Kept in the address (?period=week), so a reload or a shared link shows the same numbers.
  const [params, setParams] = useSearchParams();
  const period = PERIODS.find((value) => value === params.get('period')) ?? 'month';
  const now = useNow();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={strings.revenue.title}
        subtitle={strings.revenue.subtitle(periodText(period, now))}
        actions={
          <>
            <Select
              label={strings.revenue.period}
              options={PERIOD_OPTIONS}
              value={period}
              onChange={(next) => setParams(next === 'month' ? {} : { period: next })}
            />
            <ExportButton kind="mis">{strings.revenue.downloadMis}</ExportButton>
          </>
        }
      />
      <RevenueTiles period={period} />
      <div className="grid gap-5 xl:grid-cols-[1.64fr_1fr]">
        <ProjectionCard />
        <LeakageCard />
      </div>
      <ClaimsCard />
      <PayerTiles />
    </div>
  );
}

/** "December so far (1–8 Dec)" */
function periodText(period: PeriodParameter, now: Date): string {
  const { range } = strings.revenue;
  switch (period) {
    case 'today':
      return range.today(formatDayRange(now, now));
    case 'week':
      return range.week(formatDayRange(addDays(now, -6), now));
    case 'month':
      return range.month(formatDayRange(addDays(now, 1 - istCalendar(now).day), now), formatMonthLong(now));
  }
}

function RevenueTiles({ period }: { period: PeriodParameter }) {
  // Keeps the old numbers, dimmed, while another period loads, so the page does not flash.
  const query = useGetRevenueSummary({ period }, { query: { placeholderData: keepPreviousData } });
  if (query.isError && !query.data) return <CardFallback query={query} />;
  return (
    <KpiRow
      kpis={query.data?.kpis}
      count={5}
      className="min-[88rem]:grid-cols-5"
      stale={query.isPlaceholderData}
    />
  );
}

function PayerTiles() {
  const query = useGetPayerSummary();
  if (query.isError && !query.data) return <CardFallback query={query} />;
  return (
    <KpiRow label={strings.revenue.payers} kpis={query.data?.kpis} count={4} className="xl:grid-cols-4" />
  );
}
