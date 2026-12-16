import { BranchSelect } from '../../shell/BranchSelect';
import { ExportButton } from '../../shell/ExportButton';
import { PageHeader } from '../../shell/PageHeader';
import { useBranchFilter } from '../../shell/useBranchFilter';
import { strings } from '../../strings';
import { BranchesTable } from './BranchesTable';
import { BriefingCard } from './BriefingCard';
import { ForecastCard } from './ForecastCard';
import { KpiTiles } from './KpiTiles';
import { NetworkHealthCard } from './NetworkHealthCard';
import { SmartAlertsCard } from './SmartAlertsCard';

/** The branch filter drives the tiles, forecast and alerts. The other panels always show the whole group. */
export function CommandScreen() {
  const { branches, branch, branchName, setBranch } = useBranchFilter();
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={strings.command.title}
        subtitle={strings.command.subtitle(branchName ?? strings.allBranches)}
        actions={
          <>
            <BranchSelect branches={branches} value={branch} onChange={setBranch} withAll />
            <ExportButton kind="board-pack">{strings.command.exportBoardPack}</ExportButton>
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
