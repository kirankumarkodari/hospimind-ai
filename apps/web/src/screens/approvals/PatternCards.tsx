import { useGetApprovalPatterns, useRunPatternAction, type Insight } from '@hospimind/contracts';
import { COMING_SOON, formatPercent } from '@hospimind/domain';
import { Button, Card, useToast } from '@hospimind/ui-web';
import { Check, Sparkle } from 'lucide-react';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';
import { useCan } from '../../useCan';

/** Things the AI noticed across many requests, one card each. */
export function PatternCards() {
  const query = useGetApprovalPatterns();
  if (!query.data) return <CardFallback query={query} className="min-h-48" />;
  if (query.data.length === 0) {
    return (
      <Card>
        <p className="text-ink-secondary">{strings.approvals.noPatterns}</p>
      </Card>
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-5">
      {query.data.map((pattern) => (
        <PatternCard key={pattern.id} pattern={pattern} />
      ))}
    </div>
  );
}

function PatternCard({ pattern }: { pattern: Insight }) {
  const toast = useToast();
  const can = useCan();
  const { mutate, isPending } = useRunPatternAction({
    mutation: { onError: () => toast(strings.actionFailed) },
  });
  const { id, eyebrow, title, detail, confidencePct, status, actions } = pattern;
  const done = status === 'done';
  return (
    <Card variant="ai" className="flex-1">
      <p className="flex items-center gap-2 text-xs font-semibold tracking-wider text-orange-300 uppercase">
        <Sparkle className="size-3.5 fill-current" aria-hidden="true" />
        {eyebrow}
      </p>
      <h2 className="mt-2.5 font-display text-lg leading-snug font-semibold">{title}</h2>
      <p className="mt-2.5">{detail}</p>
      <p className="mt-1 text-xs text-ink-secondary">{strings.confidence(formatPercent(confidencePct))}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {done && (
          <p className="mr-2 flex items-center gap-1.5 font-semibold text-teal-300">
            <Check className="size-4" aria-hidden="true" />
            {strings.approvals.patternDone}
          </p>
        )}
        {actions.map((action) => {
          if (action.target === COMING_SOON) {
            return (
              <Button key={action.id} onClick={() => toast(strings.comingSoonDemo)}>
                {action.label}
              </Button>
            );
          }
          if (done || !can('approvals.decide', 'all')) return null;
          return (
            <Button
              key={action.id}
              variant="urgent"
              disabled={isPending}
              onClick={() => mutate({ patternId: id, data: { actionId: action.id } })}
            >
              {action.label}
            </Button>
          );
        })}
      </div>
    </Card>
  );
}
