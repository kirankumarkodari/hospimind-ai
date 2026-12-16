import { formatCount } from '@hospimind/domain';
import { Button } from '@hospimind/ui-web';
import { strings } from '../strings';

export interface ShowAllFooterProps {
  shown: number;
  total: number;
  showAll: boolean;
  onChange: (showAll: boolean) => void;
}

/** Sits under a list that starts with its first few rows. */
export function ShowAllFooter({ shown, total, showAll, onChange }: ShowAllFooterProps) {
  return (
    <footer className="mt-3 flex items-center justify-between gap-4 text-xs text-ink-secondary">
      <p>{strings.list.showing(formatCount(shown), formatCount(total))}</p>
      <Button onClick={() => onChange(!showAll)}>
        {showAll ? strings.list.showFewer : strings.list.showAll}
      </Button>
    </footer>
  );
}
