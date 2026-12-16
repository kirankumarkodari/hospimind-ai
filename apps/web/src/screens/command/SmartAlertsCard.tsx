import { useGetAlerts, useRunAlertAction, type Alert } from '@hospimind/contracts';
import { AiBadge, Button, Card, SectionHeader, StatusDot, useToast } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';
import { useCan } from '../../useCan';

export function SmartAlertsCard({ branch }: { branch: string }) {
  const query = useGetAlerts({ branch }, { query: { placeholderData: keepPreviousData } });
  if (!query.data) return <CardFallback query={query} className="min-h-96" />;
  const { urgentCount, items } = query.data;
  return (
    <Card className={query.isPlaceholderData ? 'opacity-60' : ''}>
      <SectionHeader
        title={strings.alerts.title}
        badge={<AiBadge>{strings.alerts.badge}</AiBadge>}
        aside={
          urgentCount > 0 && (
            <span className="font-semibold text-orange-300">{strings.alerts.urgentCount(urgentCount)}</span>
          )
        }
      />
      {items.length === 0 && <p className="mt-4 text-ink-secondary">{strings.alerts.none}</p>}
      <ul className="mt-3 flex flex-col gap-2.5">
        {items.map((alert) => (
          <li key={alert.id}>
            <AlertRow alert={alert} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function AlertRow({ alert }: { alert: Alert }) {
  const toast = useToast();
  const can = useCan();
  const { mutate, isPending } = useRunAlertAction({
    mutation: { onError: () => toast(strings.actionFailed) },
  });
  const { id, title, why, confidenceLabel, severity, status, action, branchId } = alert;
  const urgent = severity === 'urgent';
  return (
    <article className="flex items-center gap-3 rounded-lg border border-line-subtle bg-surface-cardHover p-3.5">
      <StatusDot tone={urgent ? 'warning' : 'good'} className="mt-1.5 self-start" />
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold">
          {urgent && <span className="sr-only">{strings.alerts.urgent}: </span>}
          {title}
        </h3>
        <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
          <strong className="font-semibold text-ink-primary">{strings.alerts.why}</strong> {why}
        </p>
        {confidenceLabel && (
          <p className="mt-1 text-xs text-ink-secondary">{strings.alerts.confidence(confidenceLabel)}</p>
        )}
      </div>
      {status === 'done' ? (
        <p className="flex items-center gap-1 text-xs font-semibold text-teal-300">
          <Check className="size-3.5" aria-hidden="true" />
          {strings.alerts.done}
        </p>
      ) : (
        action &&
        can('alerts.act', branchId) && (
          <Button
            variant="urgent"
            className="text-xs"
            disabled={isPending}
            onClick={() => mutate({ alertId: id, data: { actionId: action.id } })}
          >
            {action.label}
          </Button>
        )
      )}
    </article>
  );
}
