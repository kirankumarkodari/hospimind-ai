import { useGetBranches, useGetWorkforceSummary } from '@hospimind/contracts';
import { keepPreviousData } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { ALL_BRANCHES, BranchSelect } from '../../shell/BranchSelect';
import { CardFallback } from '../../shell/CardFallback';
import { KpiRow } from '../../shell/KpiRow';
import { PageHeader } from '../../shell/PageHeader';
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
  // Kept in the address (?branch=kadapa), so a reload or a shared link shows the same view.
  const [params, setParams] = useSearchParams();
  const { data: branches } = useGetBranches();
  const asked = params.get('branch') ?? ALL_BRANCHES;
  const name = branches?.find(({ id }) => id === asked)?.name;
  // An unknown branch in the address shows the whole group, once the list is there to check it.
  const branch = branches && !name ? ALL_BRANCHES : asked;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={strings.workforce.title}
        subtitle={name ? strings.workforce.branchSubtitle(name) : strings.workforce.subtitle}
        actions={
          <BranchSelect
            branches={branches}
            value={branch}
            onChange={(next) => setParams(next === ALL_BRANCHES ? {} : { branch: next })}
            withAll
          />
        }
      />
      <WorkforceTiles branch={branch} />
      <div className="grid gap-5 xl:grid-cols-[1.79fr_1fr]">
        <StaffingForecastCard branch={branch} />
        <RosterFixCards branch={branch} />
        <AttendanceCard branch={branch} scope={name ?? strings.attendance.allBranches} />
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
