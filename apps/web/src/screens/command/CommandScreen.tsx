import { useGetBranches, useRequestExport } from '@hospimind/contracts';
import { Button, useToast } from '@hospimind/ui-web';
import { ChevronDown } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '../../shell/PageHeader';
import { strings } from '../../strings';
import { useCan } from '../../useCan';
import { BranchesTable } from './BranchesTable';
import { BriefingCard } from './BriefingCard';
import { ForecastCard } from './ForecastCard';
import { KpiTiles } from './KpiTiles';
import { NetworkHealthCard } from './NetworkHealthCard';
import { SmartAlertsCard } from './SmartAlertsCard';

const ALL = 'all';

/** The branch filter drives the tiles, forecast and alerts. The other panels always show the whole group. */
export function CommandScreen() {
  // Kept in the address (?branch=kadapa), so a reload or a shared link shows the same view.
  const [params, setParams] = useSearchParams();
  const branch = params.get('branch') ?? ALL;
  const { data: branches } = useGetBranches();
  const scope = branches?.find((item) => item.id === branch)?.name ?? strings.command.allBranches;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={strings.command.title}
        subtitle={strings.command.subtitle(scope)}
        actions={
          <>
            <div className="relative">
              <select
                aria-label={strings.command.branchFilter}
                value={branch}
                onChange={({ target }) => setParams(target.value === ALL ? {} : { branch: target.value })}
                className="cursor-pointer appearance-none rounded-md border border-line-strong bg-surface-card py-2 pr-9 pl-4 font-semibold hover:border-teal-400"
              >
                <option value={ALL}>{strings.command.allBranches}</option>
                {branches?.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
                aria-hidden="true"
              />
            </div>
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
