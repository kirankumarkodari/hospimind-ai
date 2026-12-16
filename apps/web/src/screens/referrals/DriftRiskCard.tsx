import { useGetDriftRisk } from '@hospimind/contracts';
import { formatPercent, riskTone } from '@hospimind/domain';
import { AiBadge, Card, RingGauge, SectionHeader } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

/** Referrers who may stop sending patients. The ring is the AI's score and the note is its reason. */
export function DriftRiskCard({ branch }: { branch: string }) {
  const query = useGetDriftRisk({ branch }, { query: { placeholderData: keepPreviousData } });
  if (!query.data) return <CardFallback query={query} className="min-h-96" />;
  return (
    <Card className={query.isPlaceholderData ? 'opacity-60' : ''}>
      <SectionHeader title={strings.drift.title} badge={<AiBadge>{strings.drift.badge}</AiBadge>} />
      {query.data.length === 0 && <p className="mt-4 text-ink-secondary">{strings.drift.none}</p>}
      <ul className="mt-4 flex flex-col gap-2.5">
        {query.data.map(({ id, name, area, note, riskPct }) => (
          <li
            key={id}
            className="flex items-center justify-between gap-3 rounded-lg border border-line-strong bg-surface-cardHover px-3.5 py-3"
          >
            <div className="min-w-0">
              <h3 className="font-semibold">{strings.drift.person(name, area)}</h3>
              <p className="mt-0.5 text-xs text-ink-secondary">{note}</p>
            </div>
            <div>
              <span className="sr-only">{strings.drift.risk} </span>
              <RingGauge pct={riskPct} tone={riskTone(riskPct)}>
                {formatPercent(riskPct)}
              </RingGauge>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
