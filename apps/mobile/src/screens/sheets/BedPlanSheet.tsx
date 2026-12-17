import { useAcceptBedPlan, useGetBedPlan, type BedPlan } from '@hospimind/contracts';
import { formatPercent } from '@hospimind/domain';
import { colors } from '@hospimind/tokens';
import { AiEyebrow, Button, Card, useToast } from '@hospimind/ui-native';
import Check from 'lucide-react-native/icons/check';
import { Text, View } from 'react-native';
import { CardFallback } from '../../shell/CardFallback';
import { goBack } from '../../shell/goBack';
import { Sheet } from '../../shell/Sheet';
import { strings } from '../../strings';
import { useCan } from '../../useCan';

/** The AI's bed moves for one branch: the same plan as on the web app's bed board. */
export function BedPlanSheet({ branch }: { branch: string }) {
  const query = useGetBedPlan({ branch });
  return (
    <Sheet title={strings.bedPlan.title}>
      {!query.data ? (
        <CardFallback query={query} className="min-h-64" />
      ) : query.data.plan ? (
        <Plan plan={query.data.plan} branch={branch} />
      ) : (
        <Text className="font-sans text-sm text-ink-secondary">{strings.bedPlan.none}</Text>
      )}
    </Sheet>
  );
}

function Plan({ plan, branch }: { plan: BedPlan; branch: string }) {
  const toast = useToast();
  const can = useCan();
  // queryClient.ts refreshes every screen after this, so the briefing and tiles on Home follow.
  const { mutate, isPending } = useAcceptBedPlan({
    mutation: {
      onSuccess: () => {
        goBack();
        toast(strings.bedPlan.acceptedToast);
      },
      onError: () => toast(strings.actionFailed),
    },
  });
  const { id, status, title, steps, why, confidencePct } = plan;

  return (
    <Card variant="ai">
      <AiEyebrow>{strings.bedPlan.eyebrow[status]}</AiEyebrow>
      <Text className="mt-2.5 font-display text-md leading-6 text-ink-primary">{title}</Text>
      <View className="mt-3 gap-1.5">
        {steps.map(({ order, text, target }) => (
          <Text key={order} className="font-sans text-sm text-ink-primary">
            {order} · {text}
            {target && (
              <>
                {' '}
                → <Text className="font-semibold">{target}</Text>
              </>
            )}
          </Text>
        ))}
      </View>
      <Text className="mt-3 font-sans text-xs leading-5 text-ink-secondary">
        {strings.bedPlan.why} {why}
      </Text>
      <Text className="mt-1 font-sans text-xs text-ink-secondary">
        {strings.confidence(formatPercent(confidencePct))}
      </Text>
      {status === 'accepted' ? (
        <View className="mt-4 flex-row items-center gap-1.5">
          <Check size={16} color={colors.teal[300]} />
          <Text className="font-semibold text-sm text-teal-300">{strings.bedPlan.accepted}</Text>
        </View>
      ) : (
        can('beds.plan.accept', branch) && (
          <Button
            variant="urgent"
            className="mt-4"
            disabled={isPending}
            onPress={() => mutate({ planId: id })}
          >
            {strings.bedPlan.accept}
          </Button>
        )
      )}
    </Card>
  );
}
