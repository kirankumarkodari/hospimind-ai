import { Sparkle } from 'lucide-react';

/** Marks a panel whose content is an AI suggestion or prediction. */
export function AiBadge({ children }: { children: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-pill border border-line-ai bg-orange-900 px-2.5 py-0.5 text-xs font-bold tracking-wide text-orange-300 uppercase">
      <Sparkle className="size-2.5 fill-current" aria-hidden="true" />
      {children}
    </span>
  );
}
