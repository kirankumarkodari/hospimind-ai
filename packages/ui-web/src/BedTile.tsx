import type { BedStatus } from '@hospimind/tokens';
import { Sparkle } from 'lucide-react';

const STATUSES: Record<BedStatus, string> = {
  occupied: 'border-bed-occupied-border bg-bed-occupied-bg text-bed-occupied-text',
  critical:
    'border-bed-critical-border bg-linear-to-b from-bed-critical-bg to-orange-700 text-bed-critical-text',
  dischargeDue: 'border-bed-dischargeDue-border bg-bed-dischargeDue-bg text-bed-dischargeDue-text',
  cleaning: 'border-bed-cleaning-border bg-bed-cleaning-bg text-bed-cleaning-text',
  free: 'border-dashed border-bed-free-border bg-bed-free-bg text-bed-free-text',
  reserved: 'border-bed-reserved-border bg-bed-reserved-bg text-bed-reserved-text',
};

export interface BedTileProps {
  /** The bed number, e.g. "IC-03". */
  label: string;
  status: BedStatus;
  /** One short word under the bed number. */
  caption?: string;
  /** AI chance that the patient goes home today, e.g. "88%". */
  chance?: string;
  /** The whole tile in words, for screen readers. */
  description: string;
}

export function BedTile({ label, status, caption, chance, description }: BedTileProps) {
  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className={`flex h-13 flex-col items-center justify-center rounded-md border ${STATUSES[status]} ${status === 'critical' ? 'shadow-md shadow-orange-500/30' : ''}`}
      >
        <span className="font-display text-xs font-semibold whitespace-nowrap">{label}</span>
        {caption && <span className="text-[0.625rem] leading-tight font-medium">{caption}</span>}
      </div>
      {chance && (
        <span
          aria-hidden="true"
          className="absolute -top-2 -right-1 flex items-center gap-0.5 rounded-pill border border-line-ai bg-orange-900 px-1.5 text-[0.625rem] leading-3.5 font-bold text-orange-300"
        >
          <Sparkle className="size-2 fill-current" />
          {chance}
        </span>
      )}
      <span className="sr-only">{description}</span>
    </div>
  );
}

/** The small coloured square in the legend. Always put the status in words next to it. */
export function BedSwatch({ status }: { status: BedStatus }) {
  return (
    <span aria-hidden="true" className={`size-4 shrink-0 rounded-[0.25rem] border ${STATUSES[status]}`} />
  );
}
