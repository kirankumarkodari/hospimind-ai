import { useGetVisitPlan, useSendVisitPlan } from '@hospimind/contracts';
import { formatPercent } from '@hospimind/domain';
import { AiEyebrow, Button, Card, SectionHeader, useToast } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';
import { useCan } from '../../useCan';

export function VisitPlanCard({ branch }: { branch: string }) {
  const toast = useToast();
  const can = useCan();
  const query = useGetVisitPlan({ branch }, { query: { placeholderData: keepPreviousData } });
  // queryClient.ts refreshes every screen after this, so the card comes back as "sent".
  const { mutate, isPending } = useSendVisitPlan({
    mutation: {
      onSuccess: () => toast(strings.visitPlan.sentToast),
      onError: () => toast(strings.actionFailed),
    },
  });
  if (!query.data) return <CardFallback query={query} className="min-h-64" />;

  const stale = query.isPlaceholderData;
  const { plan } = query.data;
  if (!plan) {
    return (
      <Card className={stale ? 'opacity-60' : ''}>
        <SectionHeader title={strings.visitPlan.title} />
        <p className="mt-3 text-ink-secondary">{strings.visitPlan.none}</p>
      </Card>
    );
  }

  const { id, branchIds, status, eyebrow, title, stops, confidencePct, sendLabel } = plan;
  // One route can visit referrers of several branches, so the sender needs access to all of them.
  const maySend = branchIds.every((item) => can('referrals.visits.send', item));
  return (
    <Card variant="ai" className={stale ? 'opacity-60' : ''}>
      <AiEyebrow>{eyebrow}</AiEyebrow>
      <h2 className="mt-2.5 font-display text-md leading-snug font-semibold">{title}</h2>
      <ol className="mt-3 flex flex-col gap-1.5">
        {stops.map(({ time, text }) => (
          <li key={time}>
            {time} · {text}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-ink-secondary">{strings.confidence(formatPercent(confidencePct))}</p>
      {status === 'sent' ? (
        <p className="mt-3 flex items-center gap-1.5 font-semibold text-teal-300">
          <Check className="size-4" aria-hidden="true" />
          {strings.visitPlan.sent}
        </p>
      ) : (
        maySend && (
          <Button
            variant="urgent"
            className="mt-3"
            // Off while another branch loads, because it may not be on this route.
            disabled={isPending || stale}
            onClick={() => mutate({ planId: id })}
          >
            {sendLabel}
          </Button>
        )
      )}
    </Card>
  );
}
