import { useGetDashboardSummary } from '@hospimind/contracts';
import { keepPreviousData } from '@tanstack/react-query';
import { CardFallback } from '../../shell/CardFallback';
import { KpiRow } from '../../shell/KpiRow';

export function KpiTiles({ branch }: { branch: string }) {
  // Keeps the old numbers, dimmed, while another branch loads, so the page does not flash.
  const query = useGetDashboardSummary({ branch }, { query: { placeholderData: keepPreviousData } });
  if (query.isError && !query.data) return <CardFallback query={query} />;
  return (
    <KpiRow
      kpis={query.data?.kpis}
      count={6}
      // Six in a row only from 1408 px: in narrower tiles the money values squeeze out the trend line.
      className="min-[88rem]:grid-cols-6"
      stale={query.isPlaceholderData}
    />
  );
}
