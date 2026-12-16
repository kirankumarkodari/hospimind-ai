import type { ReactNode } from 'react';

export interface SectionHeaderProps {
  title: string;
  /** Sits next to the title. */
  badge?: ReactNode;
  /** Sits at the far right. */
  aside?: ReactNode;
}

export function SectionHeader({ title, badge, aside }: SectionHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <div className="flex items-center gap-2">
        <h2 className="font-display text-md font-semibold">{title}</h2>
        {badge}
      </div>
      {aside && <div className="text-xs text-ink-secondary">{aside}</div>}
    </header>
  );
}
