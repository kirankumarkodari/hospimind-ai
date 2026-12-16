import { useGetWorkforceAttention } from '@hospimind/contracts';
import { Card, SectionHeader } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

/**
 * Facts from attendance records, for a manager to follow up. Never a guess about the reason.
 * No AI badge, unlike the design: next to a named person it would look like a judgement.
 */
export function AttentionCard({ branch }: { branch: string }) {
  const query = useGetWorkforceAttention({ branch }, { query: { placeholderData: keepPreviousData } });
  if (!query.data) return <CardFallback query={query} className="min-h-72" />;
  return (
    <Card className={query.isPlaceholderData ? 'opacity-60' : ''}>
      <SectionHeader title={strings.attention.title} />
      {query.data.length === 0 && <p className="mt-3 text-ink-secondary">{strings.attention.none}</p>}
      <ul className="mt-3 flex flex-col gap-2.5">
        {query.data.map(({ id, name, context, note, severity }) => {
          const first = severity !== 'info';
          return (
            <li
              key={id}
              className={`rounded-lg border px-3.5 py-3 ${
                first ? 'border-line-ai bg-orange-900' : 'border-line-strong bg-surface-cardHover'
              }`}
            >
              <h3 className="font-semibold">
                {first && <span className="sr-only">{strings.attention.first} </span>}
                {strings.attention.person(name, context)}
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">{note}</p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
