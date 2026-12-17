import { useDecideApproval, type Approval, type ApprovalType, type Verdict } from '@hospimind/contracts';
import { formatInr, formatPercent } from '@hospimind/domain';
import { colors } from '@hospimind/tokens';
import { Button, Card, DisplayNumber, useToast } from '@hospimind/ui-native';
import { useIsMutating } from '@tanstack/react-query';
import Sparkle from 'lucide-react-native/icons/sparkle';
import { Text, View } from 'react-native';
import { strings } from '../../strings';
import { useCan } from '../../useCan';

const text = strings.approvals;

const TYPE_TEXT: Record<ApprovalType, string> = {
  discount: 'text-orange-300',
  purchase: 'text-blue-300',
  refund: 'text-ink-secondary',
};
const VERDICT_STYLE: Record<Verdict, { border: string; text: string; icon: string }> = {
  approve: { border: 'border-teal-400/30', text: 'text-teal-300', icon: colors.teal[300] },
  your_call: { border: 'border-yellow-400/30', text: 'text-yellow-400', icon: colors.yellow[400] },
  hold: { border: 'border-orange-400/30', text: 'text-orange-400', icon: colors.orange[400] },
};

/** One request: what is asked, what Hospimind suggests and why, and the owner's two buttons. */
export function ApprovalCard({ approval }: { approval: Approval }) {
  const { type, title, subtitle, branchName, amountPaise, recommendation } = approval;
  const { verdict, scorePct, reason } = recommendation;
  const style = VERDICT_STYLE[verdict];
  return (
    <Card>
      <View className="flex-row items-center justify-between gap-3">
        <Text className={`flex-1 font-semibold text-xs uppercase tracking-wider ${TYPE_TEXT[type]}`}>
          {text.eyebrow(text.types[type], branchName)}
        </Text>
        {/* The exact amount, as on web: "₹3.7 L" for ₹3,65,000 is too rough to decide on. */}
        {amountPaise != null && (
          <DisplayNumber className="text-lg text-ink-primary">{formatInr(amountPaise)}</DisplayNumber>
        )}
      </View>
      <Text accessibilityRole="header" className="mt-0.5 font-semibold text-md text-ink-primary">
        {title}
      </Text>
      <Text className="mt-0.5 font-sans text-sm text-ink-secondary">{subtitle}</Text>
      <View
        className={`mt-3 flex-row gap-2.5 rounded-md border bg-surface-inset px-3 py-2.5 ${style.border}`}
      >
        <View className="pt-1">
          <Sparkle size={12} color={style.icon} fill={style.icon} />
        </View>
        <View className="flex-1">
          <Text className={`font-semibold text-sm ${style.text}`}>
            {text.verdict(text.verdicts[verdict], formatPercent(scorePct))}
          </Text>
          <Text className="mt-0.5 font-sans text-xs leading-5 text-ink-secondary">{reason}</Text>
        </View>
      </View>
      <DecisionButtons approval={approval} />
    </Card>
  );
}

function DecisionButtons({ approval: { id, title, branchId } }: { approval: Approval }) {
  const toast = useToast();
  const can = useCan();
  // queryClient.ts refreshes every screen after this, so the Home tile and the briefing follow.
  const { mutate } = useDecideApproval({
    mutation: {
      onSuccess: ({ status }) =>
        toast(status === 'approved' ? text.approvedToast(title) : text.declinedToast(title)),
      onError: () => toast(strings.actionFailed),
    },
  });
  // True for every card until the new list is here. The next card moves up under the thumb, so the
  // second half of a double tap must not decide that one too.
  const busy = useIsMutating() > 0;
  // A request with no branch covers the whole group.
  if (!can('approvals.decide', branchId ?? 'all')) return null;
  return (
    <View className="mt-3 flex-row gap-2">
      <Button
        className="flex-1"
        label={text.buttonFor(text.decline, title)}
        disabled={busy}
        onPress={() => mutate({ approvalId: id, data: { decision: 'decline' } })}
      >
        {text.decline}
      </Button>
      <Button
        className="flex-1"
        variant="primary"
        label={text.buttonFor(text.approve, title)}
        disabled={busy}
        onPress={() => mutate({ approvalId: id, data: { decision: 'approve' } })}
      >
        {text.approve}
      </Button>
    </View>
  );
}
