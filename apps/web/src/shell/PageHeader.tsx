import type { ReactNode } from 'react';
import { strings } from '../strings';

export interface PageHeaderProps {
  title: string;
  subtitle: string;
  /** Filters and buttons on the right. */
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      {/* React moves this to the top of the document: the name on the browser tab. */}
      <title>{strings.tabTitle(title)}</title>
      <div>
        <h1 className="font-display text-2xl font-semibold">{title}</h1>
        <p className="mt-0.5 text-ink-secondary">{subtitle}</p>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}
