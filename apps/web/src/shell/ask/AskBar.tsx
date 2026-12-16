import { Sparkle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { strings } from '../../strings';
import { useCan } from '../../useCan';
import { AskPanel } from './AskPanel';

/** The search-like box at the top of every screen. It opens the Ask panel, and so does Ctrl K. */
export function AskBar({ className }: { className: string }) {
  const [open, setOpen] = useState(false);
  const allowed = useCan()('ai.ask');

  useEffect(() => {
    if (!allowed) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault(); // Browsers use Ctrl K for their own search box.
      setOpen((isOpen) => !isOpen);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [allowed]);

  // Keeps the clock and the bell on the right.
  if (!allowed) return <div className="flex-1" />;
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={`${className} flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-4.5 text-left text-ink-secondary hover:border-teal-400`}
      >
        <Sparkle className="size-4 shrink-0 fill-current text-orange-400" aria-hidden="true" />
        <span className="truncate">{strings.topBar.ask}</span>
        <kbd className="ml-auto shrink-0 rounded-sm border border-line-strong px-2 py-0.5 font-sans text-xs">
          {strings.topBar.askShortcut}
        </kbd>
      </button>
      <AskPanel open={open} onClose={() => setOpen(false)} />
    </>
  );
}
