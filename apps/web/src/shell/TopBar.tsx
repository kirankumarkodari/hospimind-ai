import { formatDateTime } from '@hospimind/domain';
import { StatusDot } from '@hospimind/ui-web';
import { useNow } from '../clock';
import { strings } from '../strings';
import { AskBar } from './ask/AskBar';
import { Notifications } from './Notifications';

const BOX = 'h-12.5 rounded-lg border border-line-strong bg-surface-card';

export function TopBar() {
  const now = useNow();
  return (
    <header className="flex items-center gap-3">
      <AskBar className={BOX} />
      <p className={`${BOX} flex shrink-0 items-center gap-2 px-4`}>
        <StatusDot tone="good" />
        {strings.topBar.live(formatDateTime(now))}
      </p>
      <Notifications className={BOX} />
    </header>
  );
}
