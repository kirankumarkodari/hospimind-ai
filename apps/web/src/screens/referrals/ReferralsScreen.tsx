import { useGetReferralSummary } from '@hospimind/contracts';
import { Button, useToast } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { BranchSelect } from '../../shell/BranchSelect';
import { CardFallback } from '../../shell/CardFallback';
import { KpiRow } from '../../shell/KpiRow';
import { PageHeader } from '../../shell/PageHeader';
import { useBranchFilter } from '../../shell/useBranchFilter';
import { strings } from '../../strings';
import { DriftRiskCard } from './DriftRiskCard';
import { TopReferrersCard } from './TopReferrersCard';
import { VisitPlanCard } from './VisitPlanCard';
import { WeeklyReferralsCard } from './WeeklyReferralsCard';

/** The people and places that send patients, so the hospital can look after the relationship. */
export function ReferralsScreen() {
  const toast = useToast();
  const { branches, branch, branchName, setBranch } = useBranchFilter();
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={strings.referrals.title}
        subtitle={branchName ? strings.referrals.branchSubtitle(branchName) : strings.referrals.subtitle}
        actions={
          <>
            <BranchSelect branches={branches} value={branch} onChange={setBranch} withAll />
            <Button variant="primary" onClick={() => toast(strings.comingSoonDemo)}>
              {strings.referrals.planVisits}
            </Button>
          </>
        }
      />
      <ReferralTiles branch={branch} />
      <div className="grid gap-5 xl:grid-cols-[1.88fr_1fr]">
        <TopReferrersCard branch={branch} />
        <DriftRiskCard branch={branch} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <WeeklyReferralsCard branch={branch} />
        <VisitPlanCard branch={branch} />
      </div>
    </div>
  );
}

function ReferralTiles({ branch }: { branch: string }) {
  // Keeps the old numbers, dimmed, while another branch loads, so the page does not flash.
  const query = useGetReferralSummary({ branch }, { query: { placeholderData: keepPreviousData } });
  if (query.isError && !query.data) return <CardFallback query={query} />;
  return (
    <KpiRow
      kpis={query.data?.kpis}
      count={5}
      className="min-[88rem]:grid-cols-5"
      stale={query.isPlaceholderData}
    />
  );
}
