import { useGetApprovalRules } from '@hospimind/contracts';
import { Card, SectionHeader } from '@hospimind/ui-web';
import type { Ref } from 'react';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

/** The ref lets the "Approval rules" button at the top jump here. */
export function RulesCard({ ref }: { ref: Ref<HTMLElement> }) {
  const query = useGetApprovalRules();
  if (!query.data) return <CardFallback query={query} className="min-h-48" />;
  return (
    <Card ref={ref} tabIndex={-1} aria-label={strings.approvals.rules} className="focus:border-teal-400">
      <SectionHeader title={strings.approvals.rules} />
      {query.data.length === 0 && <p className="mt-3 text-ink-secondary">{strings.approvals.noRules}</p>}
      <ul className="mt-2 flex flex-col gap-1.5">
        {query.data.map(({ id, text }) => (
          <li key={id}>{text}</li>
        ))}
      </ul>
    </Card>
  );
}
