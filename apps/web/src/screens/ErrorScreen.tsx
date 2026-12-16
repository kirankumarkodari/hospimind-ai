import { Button } from '@hospimind/ui-web';
import { PageHeader } from '../shell/PageHeader';
import { strings } from '../strings';

/**
 * Takes the place of a screen that crashed, or whose file could not be downloaded, which can happen
 * when a new version was released while the app was open. Reloading fixes that one.
 */
export function ErrorScreen() {
  return (
    <div role="alert">
      <PageHeader title={strings.crashed.title} subtitle={strings.crashed.body} />
      <Button variant="primary" className="mt-4" onClick={() => window.location.reload()}>
        {strings.crashed.reload}
      </Button>
    </div>
  );
}
