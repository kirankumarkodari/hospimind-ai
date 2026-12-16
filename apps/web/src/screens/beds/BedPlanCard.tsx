import { useAcceptBedPlan, useGetBedPlan } from '@hospimind/contracts';
import { formatPercent } from '@hospimind/domain';
import { Button, Card, SectionHeader, useToast } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { Check, Sparkle } from 'lucide-react';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';
import { useCan } from '../../useCan';

export function BedPlanCard({ branch }: { branch: string }) {
  const toast = useToast();
  const can = useCan();
  const query = useGetBedPlan({ branch }, { query: { placeholderData: keepPreviousData } });
  // queryClient.ts refreshes every screen after this, so the board, tiles and forecast all follow.
  const { mutate, isPending } = useAcceptBedPlan({
    mutation: {
      onSuccess: () => toast(strings.bedPlan.acceptedToast),
      onError: () => toast(strings.actionFailed),
    },
  });
  if (!query.data) return <CardFallback query={query} className="min-h-72" />;

  const stale = query.isPlaceholderData;
  const { plan } = query.data;
  if (!plan) {
    return (
      <Card className={stale ? 'opacity-60' : ''}>
        <SectionHeader title={strings.bedPlan.title} />
        <p className="mt-3 text-ink-secondary">{strings.bedPlan.none}</p>
      </Card>
    );
  }

  const { id, status, title, steps, why, confidencePct } = plan;
  return (
    <Card variant="ai" className={stale ? 'opacity-60' : ''}>
      <p className="flex items-center gap-2 text-xs font-semibold tracking-wider text-orange-300 uppercase">
        <Sparkle className="size-3.5 fill-current" aria-hidden="true" />
        {strings.bedPlan.eyebrow[status]}
      </p>
      <h2 className="mt-2.5 font-display text-md leading-snug font-semibold">{title}</h2>
      <ol className="mt-3 flex flex-col gap-1.5">
        {steps.map(({ order, text, target }) => (
          <li key={order}>
            {order} · {text}
            {target && (
              <>
                {' '}
                → <strong className="font-semibold whitespace-nowrap">{target}</strong>
              </>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-ink-secondary">
        {strings.bedPlan.why} {why}
      </p>
      <p className="mt-1 text-xs text-ink-secondary">{strings.confidence(formatPercent(confidencePct))}</p>
      {status === 'accepted' ? (
        <p className="mt-3 flex items-center gap-1.5 font-semibold text-teal-300">
          <Check className="size-4" aria-hidden="true" />
          {strings.bedPlan.accepted}
        </p>
      ) : (
        can('beds.plan.accept', branch) && (
          <div className="mt-3 flex gap-2">
            {/* Off while another branch loads, because the plan on screen is still the old branch's. */}
            <Button variant="urgent" disabled={isPending || stale} onClick={() => mutate({ planId: id })}>
              {strings.bedPlan.accept}
            </Button>
            <Button disabled={isPending || stale} onClick={() => toast(strings.comingSoonDemo)}>
              {strings.bedPlan.edit}
            </Button>
          </div>
        )
      )}
    </Card>
  );
}
