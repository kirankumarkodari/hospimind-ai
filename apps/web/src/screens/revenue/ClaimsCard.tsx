import { useApplyClaimAction, useGetClaimsAtRisk, type ClaimRisk } from '@hospimind/contracts';
import { formatInr, formatPercent, riskTone, SUBMIT_CLAIM } from '@hospimind/domain';
import {
  AiBadge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  ProgressBar,
  SectionHeader,
  useToast,
  type Column,
} from '@hospimind/ui-web';
import { Check } from 'lucide-react';
import { useState } from 'react';
import { CardFallback } from '../../shell/CardFallback';
import { ShowAllFooter } from '../../shell/ShowAllFooter';
import { strings } from '../../strings';
import { useCan } from '../../useCan';

const { columns, confirm } = strings.claims;

/** As many rows as the design shows. The rest open with "Show all". */
const FIRST_ROWS = 6;

const RISK_TEXT = { good: 'text-teal-300', caution: 'text-yellow-400', warning: 'text-orange-400' } as const;

const COLUMNS: readonly Column<ClaimRisk>[] = [
  { header: columns.claim, cell: ({ claimNo }) => claimNo },
  {
    header: columns.patientCase,
    cell: ({ caseLabel, branchName }) => strings.claims.patientCase(caseLabel, branchName),
  },
  { header: columns.payer, cell: ({ payer }) => payer },
  { header: columns.amount, cell: ({ amountPaise }) => formatInr(amountPaise) },
  {
    header: columns.risk,
    cell: ({ riskPct }) => {
      const tone = riskTone(riskPct);
      return (
        <div className="flex items-center gap-2">
          <div className="w-17.5">
            <ProgressBar pct={riskPct} tone={tone} />
          </div>
          <span className={`font-semibold ${RISK_TEXT[tone]}`}>{formatPercent(riskPct)}</span>
        </div>
      );
    },
  },
  {
    header: columns.reason,
    cell: ({ reason }) => (
      <span className="block min-w-36 text-xs whitespace-normal text-ink-secondary">{reason}</span>
    ),
  },
  { header: columns.fix, cell: (claim) => <FixButton claim={claim} /> },
];

export function ClaimsCard() {
  const [showAll, setShowAll] = useState(false);
  const query = useGetClaimsAtRisk();
  if (!query.data) return <CardFallback query={query} className="min-h-112" />;

  const claims = query.data;
  const rows = showAll ? claims : claims.slice(0, FIRST_ROWS);
  return (
    <Card>
      <SectionHeader
        title={strings.claims.title}
        badge={<AiBadge>{strings.claims.badge}</AiBadge>}
        aside={strings.claims.aside}
      />
      {claims.length === 0 ? (
        <p className="mt-4 text-ink-secondary">{strings.claims.none}</p>
      ) : (
        <div className="mt-2">
          <DataTable
            caption={strings.claims.title}
            columns={COLUMNS}
            rows={rows}
            rowKey={(claim) => claim.id}
          />
        </div>
      )}
      {claims.length > FIRST_ROWS && (
        <ShowAllFooter shown={rows.length} total={claims.length} showAll={showAll} onChange={setShowAll} />
      )}
    </Card>
  );
}

/**
 * Two steps: the fix first, then the same button becomes "Submit", which asks before it sends.
 * The API says which step is next.
 */
function FixButton({ claim }: { claim: ClaimRisk }) {
  const toast = useToast();
  const can = useCan();
  const [asking, setAsking] = useState(false);
  // queryClient.ts refreshes every screen after this, so the tiles, projection and briefing all follow.
  const { mutate, isPending } = useApplyClaimAction({
    mutation: {
      onSuccess: ({ claimNo, status, payer, riskPct }) =>
        toast(
          status === 'submitted'
            ? strings.claims.submittedToast(claimNo, payer)
            : strings.claims.fixedToast(claimNo, formatPercent(riskPct)),
        ),
      onError: () => toast(strings.actionFailed),
    },
  });
  const { id, claimNo, caseLabel, branchId, branchName, payer, amountPaise, riskPct, fix, status } = claim;
  const submits = fix.key === SUBMIT_CLAIM;
  const run = () => mutate({ claimId: id, data: { fixKey: fix.key } });

  if (status === 'submitted') {
    return (
      <p className="flex min-h-8.5 items-center gap-1.5 text-xs font-semibold text-teal-300">
        <Check className="size-3.5" aria-hidden="true" />
        {strings.claims.submitted}
      </p>
    );
  }
  // Still worth reading for someone who may not act on it: it says what the claim needs.
  if (!can('claims.fix', branchId)) return <span className="text-xs text-ink-secondary">{fix.label}</span>;
  return (
    <>
      <Button
        className="text-xs"
        aria-label={strings.claims.buttonFor(fix.label, claimNo)}
        disabled={isPending}
        onClick={(event) => {
          // The second half of a double click belongs to the step before, so it must not start this one.
          if (event.detail >= 2) return;
          if (submits) setAsking(true);
          else run();
        }}
      >
        {fix.label}
      </Button>
      {submits && (
        <ConfirmDialog
          open={asking}
          title={confirm.title(claimNo, payer)}
          confirmLabel={confirm.confirm}
          cancelLabel={confirm.cancel}
          onCancel={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false);
            run();
          }}
        >
          {confirm.body(
            strings.claims.patientCase(caseLabel, branchName),
            formatInr(amountPaise),
            formatPercent(riskPct),
          )}
        </ConfirmDialog>
      )}
    </>
  );
}
