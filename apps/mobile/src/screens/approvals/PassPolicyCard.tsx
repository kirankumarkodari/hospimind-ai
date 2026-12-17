import { useBulkApprove, useGetApprovalsSummary } from '@hospimind/contracts';
import { formatCount, formatLakhCrore } from '@hospimind/domain';
import { colors } from '@hospimind/tokens';
import { Button, Card, ConfirmDialog, useToast } from '@hospimind/ui-native';
import { useIsMutating } from '@tanstack/react-query';
import Sparkle from 'lucide-react-native/icons/sparkle';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';
import { useCan } from '../../useCan';

const text = strings.approvals;

/** "3 pass policy · ₹2.1 L total", with one button for all of them. Gone when none pass. */
export function PassPolicyCard() {
  const toast = useToast();
  const can = useCan();
  const [asking, setAsking] = useState(false);
  const busy = useIsMutating() > 0;
  const query = useGetApprovalsSummary();
  const { mutate } = useBulkApprove({
    mutation: {
      onSuccess: ({ approvedCount, amountPaise }) =>
        toast(text.approvedAllToast(approvedCount, formatLakhCrore(amountPaise))),
      onError: () => toast(strings.actionFailed),
    },
  });
  if (!query.data) return <CardFallback query={query} className="min-h-20" />;

  const { passPolicy: count, passPolicyAmountPaise } = query.data.owner;
  if (count === 0) return null;
  const amount = formatLakhCrore(passPolicyAmountPaise);
  return (
    <Card variant="ai" className="flex-row items-center gap-2">
      {/* In a box of its own, so the browser preview also draws it above the gradient. */}
      <View>
        <Sparkle size={14} color={colors.orange[400]} fill={colors.orange[400]} />
      </View>
      <Text className="flex-1 font-sans text-sm text-ink-primary">
        <Text className="font-semibold">{formatCount(count)}</Text> {text.passPolicy(count, amount)}
      </Text>
      {can('approvals.decide', 'all') && (
        <Button variant="urgent" disabled={busy} onPress={() => setAsking(true)}>
          {text.approveAll(formatCount(count))}
        </Button>
      )}
      <ConfirmDialog
        open={asking}
        title={text.confirmAll.title(count)}
        confirmLabel={text.confirmAll.confirm(formatCount(count))}
        cancelLabel={text.confirmAll.cancel}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          mutate({ data: { scope: 'owner' } });
        }}
      >
        {text.confirmAll.body(amount)}
      </ConfirmDialog>
    </Card>
  );
}
