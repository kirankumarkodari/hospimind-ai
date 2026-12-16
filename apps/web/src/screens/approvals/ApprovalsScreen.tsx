import { ApprovalTypeFilter, useBulkApprove, useGetApprovalsSummary } from '@hospimind/contracts';
import { formatCount, formatLakhCrore } from '@hospimind/domain';
import { Button, Chip, ConfirmDialog, useToast } from '@hospimind/ui-web';
import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { CardFallback } from '../../shell/CardFallback';
import { KpiRow } from '../../shell/KpiRow';
import { PageHeader } from '../../shell/PageHeader';
import { strings } from '../../strings';
import { useCan } from '../../useCan';
import { PatternCards } from './PatternCards';
import { RequestsCard } from './RequestsCard';
import { RulesCard } from './RulesCard';

const { confirmAll } = strings.approvals;
const FILTERS = Object.values(ApprovalTypeFilter);

/** The chips filter only the list. The tiles and "Approve all that pass" always cover every type. */
export function ApprovalsScreen() {
  // Kept in the address (?type=refund), so a reload or a shared link shows the same list.
  const [params, setParams] = useSearchParams();
  const type = FILTERS.find((filter) => filter === params.get('type')) ?? 'all';
  const summary = useGetApprovalsSummary();
  const { data } = summary;
  const rulesRef = useRef<HTMLElement>(null);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={strings.approvals.title}
        subtitle={strings.approvals.subtitle}
        actions={
          <>
            {/* Moving the focus also scrolls the card into view. */}
            <Button onClick={() => rulesRef.current?.focus()}>{strings.approvals.rulesButton}</Button>
            {data && (
              <ApproveAllButton count={data.passPolicyCount} amountPaise={data.passPolicyAmountPaise} />
            )}
          </>
        }
      />
      {summary.isError && !data ? (
        <CardFallback query={summary} />
      ) : (
        <KpiRow kpis={data?.kpis} count={4} className="xl:grid-cols-4" />
      )}
      <div role="group" aria-label={strings.approvals.typeFilter} className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Chip
            key={filter}
            selected={filter === type}
            onClick={() => setParams(filter === 'all' ? {} : { type: filter })}
          >
            {strings.approvals.filters[filter]} {data && formatCount(data.counts[filter])}
          </Chip>
        ))}
      </div>
      <RequestsCard type={type} />
      <div className="grid gap-5 xl:grid-cols-[1.24fr_1fr]">
        <PatternCards />
        <RulesCard ref={rulesRef} />
      </div>
    </div>
  );
}

function ApproveAllButton({ count, amountPaise }: { count: number; amountPaise: number }) {
  const toast = useToast();
  const can = useCan();
  const [asking, setAsking] = useState(false);
  const { mutate, isPending } = useBulkApprove({
    mutation: {
      onSuccess: (result) =>
        toast(strings.approvals.approvedAllToast(result.approvedCount, formatLakhCrore(result.amountPaise))),
      onError: () => toast(strings.actionFailed),
    },
  });
  if (!can('approvals.decide', 'all')) return null;
  return (
    <>
      <Button variant="urgent" disabled={isPending || count === 0} onClick={() => setAsking(true)}>
        {strings.approvals.approveAll(formatCount(count))}
      </Button>
      <ConfirmDialog
        open={asking}
        title={confirmAll.title(count)}
        confirmLabel={confirmAll.confirm(formatCount(count))}
        cancelLabel={confirmAll.cancel}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          mutate({ data: { scope: 'all' } });
        }}
      >
        {confirmAll.body(formatLakhCrore(amountPaise))}
      </ConfirmDialog>
    </>
  );
}
