import { useGetLikelyDischarges } from '@hospimind/contracts';
import { formatPercent } from '@hospimind/domain';
import { AiBadge, Card, ProgressBar, SectionHeader } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

export function LikelyDischargesCard({ branch }: { branch: string }) {
  const query = useGetLikelyDischarges({ branch }, { query: { placeholderData: keepPreviousData } });
  if (!query.data) return <CardFallback query={query} className="min-h-72" />;
  const { items, mainBlocker } = query.data;
  return (
    <Card className={query.isPlaceholderData ? 'opacity-60' : ''}>
      <SectionHeader title={strings.discharges.title} badge={<AiBadge>{strings.discharges.badge}</AiBadge>} />
      {items.length === 0 && <p className="mt-3 text-ink-secondary">{strings.discharges.none}</p>}
      <ul className="mt-1.5">
        {items.map(({ bedLabel, summary, probabilityPct, blocker }) => (
          <li key={bedLabel} className="flex items-center gap-3 border-b border-line-subtle py-3">
            <span className="w-12 shrink-0 font-display text-xs font-semibold">{bedLabel}</span>
            <div className="min-w-0 flex-1">
              <p className="mb-1 text-xs">{summary}</p>
              <ProgressBar pct={probabilityPct} tone="good" />
            </div>
            <div className="max-w-28 shrink-0 text-right">
              <p className="font-semibold tabular-nums">{formatPercent(probabilityPct)}</p>
              <p className="text-xs text-ink-secondary">{blocker}</p>
            </div>
          </li>
        ))}
      </ul>
      {mainBlocker && <p className="mt-3 text-xs text-ink-secondary">{mainBlocker}</p>}
    </Card>
  );
}
