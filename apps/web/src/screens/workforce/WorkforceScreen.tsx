import { useGetWorkforceSummary } from '@hospimind/contracts';
import { keepPreviousData } from '@tanstack/react-query';
import { BranchSelect } from '../../shell/BranchSelect';
import { CardFallback } from '../../shell/CardFallback';
import { KpiRow } from '../../shell/KpiRow';
import { PageHeader } from '../../shell/PageHeader';
import { useBranchFilter } from '../../shell/useBranchFilter';
import { strings } from '../../strings';
import { AttendanceCard } from './AttendanceCard';
import { AttentionCard } from './AttentionCard';
import { RosterFixCards } from './RosterFixCards';
import { StaffingForecastCard } from './StaffingForecastCard';

/**
 * Everything here is read from the hospital's attendance system, which Hospimind cannot change.
 * So there are no roster, leave or overtime buttons, only a message to the nursing head.
 */
export function WorkforceScreen() {
  const { branches, branch, branchName, setBranch } = useBranchFilter();
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={strings.workforce.title}
        subtitle={branchName ? strings.workforce.branchSubtitle(branchName) : strings.workforce.subtitle}
        actions={<BranchSelect branches={branches} value={branch} onChange={setBranch} withAll />}
      />
      <WorkforceTiles branch={branch} />
      <div className="grid gap-5 xl:grid-cols-[1.79fr_1fr]">
        <StaffingForecastCard branch={branch} />
        <RosterFixCards branch={branch} />
        <AttendanceCard branch={branch} scope={branchName ?? strings.attendance.allBranches} />
        <AttentionCard branch={branch} />
      </div>
    </div>
  );
}

function WorkforceTiles({ branch }: { branch: string }) {
  // Keeps the old numbers, dimmed, while another branch loads, so the page does not flash.
  const query = useGetWorkforceSummary({ branch }, { query: { placeholderData: keepPreviousData } });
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
