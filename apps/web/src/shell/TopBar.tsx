import { formatDateTime } from '@hospimind/domain';
import { StatusDot, useToast } from '@hospimind/ui-web';
import { Sparkle } from 'lucide-react';
import { useEffect } from 'react';
import { useNow } from '../clock';
import { strings } from '../strings';
import { Notifications } from './Notifications';

const BOX = 'h-12.5 rounded-lg border border-line-strong bg-surface-card';

export function TopBar() {
  const now = useNow();
  return (
    <div className="flex items-center gap-3">
      <AskBar />
      <p className={`${BOX} flex shrink-0 items-center gap-2 px-4`}>
        <StatusDot tone="good" />
        {strings.topBar.live(formatDateTime(now))}
      </p>
      <Notifications className={BOX} />
    </div>
  );
}

/** Opens the Ask panel once that is built. Until then it says so. */
function AskBar() {
  const toast = useToast();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault(); // Browsers use Ctrl K for their own search box.
      toast(strings.comingSoonDemo);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toast]);

  return (
    <button
      type="button"
      onClick={() => toast(strings.comingSoonDemo)}
      className={`${BOX} flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-4.5 text-left text-ink-secondary hover:border-teal-400`}
    >
      <Sparkle className="size-4 shrink-0 fill-current text-orange-400" aria-hidden="true" />
      <span className="truncate">{strings.topBar.ask}</span>
      <kbd className="ml-auto shrink-0 rounded-sm border border-line-strong px-2 py-0.5 font-sans text-xs">
        {strings.topBar.askShortcut}
      </kbd>
    </button>
  );
}
