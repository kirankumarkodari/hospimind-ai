import { useGetBedBoard, useGetBranches } from '@hospimind/contracts';
import { formatCount } from '@hospimind/domain';
import { Button, useToast } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { BranchSelect } from '../../shell/BranchSelect';
import { CardFallback } from '../../shell/CardFallback';
import { KpiRow } from '../../shell/KpiRow';
import { PageHeader } from '../../shell/PageHeader';
import { strings } from '../../strings';
import { BedLegend } from './BedLegend';
import { BedPlanCard } from './BedPlanCard';
import { IcuForecastCard } from './IcuForecastCard';
import { LikelyDischargesCard } from './LikelyDischargesCard';
import { UnitCard } from './UnitCard';

/** One branch at a time: beds are assigned inside a branch, so there is no "All branches" here. */
export function BedsScreen() {
  const toast = useToast();
  // Kept in the address (?branch=nizampet), so links from other screens open the right branch.
  const [params, setParams] = useSearchParams();
  const branches = useGetBranches();
  const branch = (
    branches.data?.find(({ id }) => id === params.get('branch')) ??
    branches.data?.find(({ isPilot }) => isPilot) ??
    branches.data?.[0]
  )?.id;
  const board = useGetBedBoard(
    { branch: branch ?? '' },
    // Waits for the branch list. While another branch loads, the old board stays, dimmed.
    { query: { enabled: branch !== undefined, placeholderData: keepPreviousData } },
  );
  const { data, isPlaceholderData } = board;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={strings.beds.title}
        subtitle={
          data
            ? strings.beds.subtitle(data.branchName, formatCount(data.totalBeds), data.sourceLabel)
            : strings.loading
        }
        actions={
          <>
            <BranchSelect
              branches={branches.data}
              value={branch}
              onChange={(next) => setParams({ branch: next })}
            />
            <Button variant="primary" onClick={() => toast(strings.comingSoonDemo)}>
              {strings.beds.assign}
            </Button>
          </>
        }
      />
      {branch === undefined ? (
        <CardFallback query={branches} className="min-h-96" />
      ) : (
        <>
          {(data || !board.isError) && (
            <KpiRow
              kpis={data?.kpis}
              count={5}
              className="min-[88rem]:grid-cols-5"
              stale={isPlaceholderData}
            />
          )}
          {data && <BedLegend units={data.units} />}
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19.5rem] min-[88rem]:grid-cols-[minmax(0,1fr)_21.25rem]">
            {data ? (
              <div className={`flex min-w-0 flex-col gap-4 ${isPlaceholderData ? 'opacity-60' : ''}`}>
                {data.units.map((unit) => (
                  <UnitCard key={unit.id} unit={unit} />
                ))}
              </div>
            ) : (
              <CardFallback query={board} className="min-h-96" />
            )}
            <div className="flex min-w-0 flex-col gap-4">
              <BedPlanCard branch={branch} />
              <IcuForecastCard branch={branch} />
              <LikelyDischargesCard branch={branch} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
