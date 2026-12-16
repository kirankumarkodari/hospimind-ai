import { PageHeader } from '../../shell/PageHeader';
import { strings } from '../../strings';
import { OccupancyTile } from './OccupancyTile';

export function CommandScreen() {
  return (
    <>
      <PageHeader title={strings.command.title} subtitle={strings.command.subtitle} />
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-3 xl:grid-cols-6">
        <OccupancyTile />
      </div>
    </>
  );
}
