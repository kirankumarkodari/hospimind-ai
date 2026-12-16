import { useGetRevenueLeakage } from '@hospimind/contracts';
import { formatLakhCrore, formatPercent } from '@hospimind/domain';
import { AiBadge, Card, SectionHeader } from '@hospimind/ui-web';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

/** Money earned but not billed or collected. The urgent ones are orange. */
export function LeakageCard() {
  const query = useGetRevenueLeakage();
  if (!query.data) return <CardFallback query={query} className="min-h-96" />;
  return (
    <Card className="flex flex-col">
      <SectionHeader title={strings.leakage.title} badge={<AiBadge>{strings.leakage.badge}</AiBadge>} />
      {query.data.length === 0 && <p className="mt-4 text-ink-secondary">{strings.leakage.none}</p>}
      <ul className="mt-4 flex flex-1 flex-col gap-2.5">
        {query.data.map(({ id, title, detail, amountPaise, severity, confidencePct }) => {
          const urgent = severity === 'urgent';
          return (
            <li
              key={id}
              className={`flex flex-1 items-center justify-between gap-3 rounded-lg border px-3.5 py-3 ${
                urgent ? 'border-line-ai bg-orange-900' : 'border-line-strong bg-surface-cardHover'
              }`}
            >
              <div className="min-w-0">
                <h3 className="font-semibold">
                  {urgent && <span className="sr-only">{strings.alerts.urgent}: </span>}
                  {title}
                </h3>
                <p className="mt-0.5 text-xs text-ink-secondary">{detail}</p>
                {confidencePct !== undefined && (
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    {strings.confidence(formatPercent(confidencePct))}
                  </p>
                )}
              </div>
              <p
                className={`shrink-0 font-display text-md font-semibold tabular-nums ${urgent ? 'text-orange-300' : ''}`}
              >
                {formatLakhCrore(amountPaise)}
              </p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
