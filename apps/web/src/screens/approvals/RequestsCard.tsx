import {
  useDecideApproval,
  useListApprovals,
  type Approval,
  type ApprovalType,
  type ApprovalTypeFilter,
  type DecisionRequest,
  type Verdict,
} from '@hospimind/contracts';
import { formatCount, formatInr, formatPercent } from '@hospimind/domain';
import {
  AiBadge,
  Badge,
  Button,
  Card,
  DataTable,
  SectionHeader,
  useToast,
  type BadgeProps,
  type Column,
} from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { Sparkle } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';
import { useCan } from '../../useCan';

const { columns, types, verdicts } = strings.approvals;

/** As many rows as the design shows. The rest open with "Show all". */
const FIRST_ROWS = 7;
/** The most the API sends in one reply. */
const MAX_ROWS = 200;

const TYPE_TONE: Record<ApprovalType, BadgeProps['tone']> = {
  leave: 'blue',
  discount: 'teal',
  purchase: 'blue',
  refund: 'grey',
  overtime: 'yellow',
};
const VERDICT_TEXT: Record<Verdict, string> = {
  approve: 'text-teal-300',
  approve_then_fix: 'text-yellow-400',
  your_call: 'text-yellow-400',
  hold: 'text-orange-400',
};

const COLUMNS: readonly Column<Approval>[] = [
  {
    header: columns.type,
    cell: ({ type }) => (
      <Badge tone={TYPE_TONE[type]} className="font-medium">
        {types[type]}
      </Badge>
    ),
  },
  {
    header: columns.request,
    namesRow: true,
    cell: ({ title, subtitle }) => (
      <div className="min-w-48 whitespace-normal">
        {title}
        <span className="mt-0.5 block text-xs font-normal text-ink-secondary">{subtitle}</span>
      </div>
    ),
  },
  {
    header: columns.amount,
    cell: ({ amountPaise }) => (
      <span className="font-semibold">
        {amountPaise == null ? strings.approvals.noAmount : formatInr(amountPaise)}
      </span>
    ),
  },
  {
    header: columns.recommendation,
    cell: ({ recommendation: { verdict, scorePct, reason } }) => (
      <div className="min-w-56 whitespace-normal">
        <p className={`flex items-center gap-1.5 font-semibold ${VERDICT_TEXT[verdict]}`}>
          <Sparkle className="size-2.5 shrink-0 fill-current" aria-hidden="true" />
          {strings.approvals.verdict(verdicts[verdict], formatPercent(scorePct))}
        </p>
        <p className="mt-0.5 text-xs text-ink-secondary">{reason}</p>
      </div>
    ),
  },
  { header: columns.action, cell: (approval) => <DecisionButtons approval={approval} /> },
];

export function RequestsCard({ type }: { type: ApprovalTypeFilter }) {
  const [showAll, setShowAll] = useState(false);
  const query = useListApprovals(
    { type, limit: showAll ? MAX_ROWS : FIRST_ROWS },
    // Keeps the old rows, dimmed, while another type loads, so the page does not jump.
    { query: { placeholderData: keepPreviousData } },
  );
  if (!query.data) return <CardFallback query={query} className="min-h-128" />;

  const { items, total } = query.data;
  return (
    <Card className={query.isPlaceholderData ? 'opacity-60' : ''}>
      <SectionHeader
        title={strings.approvals.requests}
        badge={<AiBadge>{strings.approvals.badge}</AiBadge>}
        aside={strings.approvals.scoreNote}
      />
      {items.length === 0 ? (
        <p className="mt-4 text-ink-secondary">{strings.approvals.none}</p>
      ) : (
        <div className="mt-2">
          <DataTable
            caption={strings.approvals.requests}
            columns={COLUMNS}
            rows={items}
            rowKey={(row) => row.id}
          />
        </div>
      )}
      {total > FIRST_ROWS && (
        <footer className="mt-3 flex items-center justify-between gap-4 text-xs text-ink-secondary">
          <p>{strings.approvals.showing(formatCount(items.length), formatCount(total))}</p>
          <Button onClick={() => setShowAll(!showAll)}>
            {showAll ? strings.approvals.showFewer : strings.approvals.showAll}
          </Button>
        </footer>
      )}
    </Card>
  );
}

function DecisionButtons({ approval }: { approval: Approval }) {
  const toast = useToast();
  const can = useCan();
  const { id, title, branchId } = approval;
  // queryClient.ts refreshes every screen after this, so the tiles, chips and briefing all follow.
  const { mutate, isPending } = useDecideApproval({
    mutation: {
      onSuccess: ({ status }) =>
        toast(
          status === 'approved'
            ? strings.approvals.approvedToast(title)
            : strings.approvals.declinedToast(title),
        ),
      onError: () => toast(strings.actionFailed),
    },
  });
  // A request with no branch covers the whole group.
  if (!can('approvals.decide', branchId ?? 'all')) return null;

  const decide = (decision: DecisionRequest['decision']) => (event: MouseEvent) => {
    // A decided row leaves the list and the next one moves up under the pointer.
    // Ignoring the second half of a double click keeps that one from being decided by accident.
    if (event.detail < 2) mutate({ approvalId: id, data: { decision } });
  };
  return (
    <div className="flex gap-2">
      <Button
        variant="primary"
        className="text-xs"
        aria-label={strings.approvals.buttonFor(strings.approvals.approve, title)}
        disabled={isPending}
        onClick={decide('approve')}
      >
        {strings.approvals.approve}
      </Button>
      <Button
        className="text-xs"
        aria-label={strings.approvals.buttonFor(strings.approvals.decline, title)}
        disabled={isPending}
        onClick={decide('decline')}
      >
        {strings.approvals.decline}
      </Button>
    </div>
  );
}
