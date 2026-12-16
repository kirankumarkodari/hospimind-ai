import { useGetBranches, useRequestExport } from '@hospimind/contracts';
import { Button, useToast } from '@hospimind/ui-web';
import { useSearchParams } from 'react-router';
import { ALL_BRANCHES, BranchSelect } from '../../shell/BranchSelect';
import { PageHeader } from '../../shell/PageHeader';
import { strings } from '../../strings';
import { useCan } from '../../useCan';
import { BranchesTable } from './BranchesTable';
import { BriefingCard } from './BriefingCard';
import { ForecastCard } from './ForecastCard';
import { KpiTiles } from './KpiTiles';
import { NetworkHealthCard } from './NetworkHealthCard';
import { SmartAlertsCard } from './SmartAlertsCard';

/** The branch filter drives the tiles, forecast and alerts. The other panels always show the whole group. */
export function CommandScreen() {
  // Kept in the address (?branch=kadapa), so a reload or a shared link shows the same view.
  const [params, setParams] = useSearchParams();
  const branch = params.get('branch') ?? ALL_BRANCHES;
  const { data: branches } = useGetBranches();
  const scope = branches?.find((item) => item.id === branch)?.name ?? strings.allBranches;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={strings.command.title}
        subtitle={strings.command.subtitle(scope)}
        actions={
          <>
            <BranchSelect
              branches={branches}
              value={branch}
              onChange={(next) => setParams(next === ALL_BRANCHES ? {} : { branch: next })}
              withAll
            />
            <ExportButton />
          </>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[1.66fr_1fr]">
        <BriefingCard />
        <NetworkHealthCard />
      </div>
      <KpiTiles branch={branch} />
      <div className="grid gap-5 xl:grid-cols-[1.52fr_1fr]">
        <ForecastCard branch={branch} />
        <SmartAlertsCard branch={branch} />
      </div>
      <BranchesTable />
    </div>
  );
}

function ExportButton() {
  const toast = useToast();
  const can = useCan();
  const { mutate, isPending } = useRequestExport({
    mutation: {
      onSuccess: (job) => toast(job.message),
      onError: () => toast(strings.actionFailed),
    },
  });
  if (!can('exports.request')) return null;
  return (
    <Button variant="primary" disabled={isPending} onClick={() => mutate({ kind: 'board-pack' })}>
      {strings.command.exportBoardPack}
    </Button>
  );
}
