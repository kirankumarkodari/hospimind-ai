import type { BedStatus, BedUnit } from '@hospimind/contracts';
import { BedSwatch } from '@hospimind/ui-web';
import { Sparkle } from 'lucide-react';
import { strings } from '../../strings';

const ALWAYS: readonly BedStatus[] = ['occupied', 'critical', 'dischargeDue', 'cleaning', 'free'];

/** What each colour means. "Reserved" is listed only when a bed is reserved. */
export function BedLegend({ units }: { units: readonly BedUnit[] }) {
  const hasReserved = units.some(({ beds }) => beds.some(({ status }) => status === 'reserved'));
  const statuses = hasReserved ? [...ALWAYS, 'reserved' as const] : ALWAYS;
  return (
    <ul aria-label={strings.beds.legend} className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
      {statuses.map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <BedSwatch status={status} />
          {strings.beds.status[status]}
        </li>
      ))}
      <li className="flex items-center gap-1.5 text-orange-300">
        <Sparkle className="size-2.5 fill-current" aria-hidden="true" />
        {strings.beds.chanceLegend}
      </li>
    </ul>
  );
}
