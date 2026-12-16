import {
  useGetRosterSuggestions,
  useSendRosterSuggestion,
  type RosterSuggestion,
} from '@hospimind/contracts';
import { formatPercent } from '@hospimind/domain';
import { AiEyebrow, Button, Card, SectionHeader, useToast } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';
import { useCan } from '../../useCan';

/** Ways to cover a staffing gap, one card each. */
export function RosterFixCards({ branch }: { branch: string }) {
  const query = useGetRosterSuggestions({ branch }, { query: { placeholderData: keepPreviousData } });
  if (!query.data) return <CardFallback query={query} className="min-h-72" />;

  const stale = query.isPlaceholderData;
  if (query.data.length === 0) {
    return (
      <Card className={stale ? 'opacity-60' : ''}>
        <SectionHeader title={strings.rosterFix.title} />
        <p className="mt-3 text-ink-secondary">{strings.rosterFix.none}</p>
      </Card>
    );
  }
  return (
    <div className={`flex min-w-0 flex-col gap-5 ${stale ? 'opacity-60' : ''}`}>
      {query.data.map((fix) => (
        <RosterFixCard key={fix.id} fix={fix} stale={stale} />
      ))}
    </div>
  );
}

function RosterFixCard({ fix, stale }: { fix: RosterSuggestion; stale: boolean }) {
  const toast = useToast();
  const can = useCan();
  // Sends a message to a person. The roster itself stays in the hospital's own system.
  const { mutate, isPending } = useSendRosterSuggestion({
    mutation: {
      onSuccess: () => toast(strings.rosterFix.sentToast),
      onError: () => toast(strings.actionFailed),
    },
  });
  const { id, branchId, status, title, steps, why, confidencePct, sendToLabel } = fix;
  return (
    <Card variant="ai" className="flex-1">
      <AiEyebrow>{strings.rosterFix.eyebrow[status]}</AiEyebrow>
      <h2 className="mt-2.5 font-display text-md leading-snug font-semibold">{title}</h2>
      <ol className="mt-3 flex flex-col gap-1.5">
        {steps.map((step, index) => (
          <li key={step}>
            {index + 1} · {step}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-ink-secondary">{why}</p>
      <p className="mt-1 text-xs text-ink-secondary">{strings.confidence(formatPercent(confidencePct))}</p>
      {status === 'sent' ? (
        <p className="mt-3 flex items-center gap-1.5 font-semibold text-teal-300">
          <Check className="size-4" aria-hidden="true" />
          {strings.rosterFix.sent}
        </p>
      ) : (
        can('workforce.roster.send', branchId) && (
          <Button
            variant="urgent"
            className="mt-3"
            // Off while another branch loads, because the card on screen is still the old branch's.
            disabled={isPending || stale}
            onClick={() => mutate({ suggestionId: id })}
          >
            {sendToLabel}
          </Button>
        )
      )}
    </Card>
  );
}
