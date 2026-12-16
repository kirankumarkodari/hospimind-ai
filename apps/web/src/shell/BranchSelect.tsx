import type { Branch } from '@hospimind/contracts';
import { ChevronDown } from 'lucide-react';
import { strings } from '../strings';

/** The choice that means the whole group. The API understands it too. */
export const ALL_BRANCHES = 'all';

export interface BranchSelectProps {
  branches: readonly Branch[] | undefined;
  value: string | undefined;
  onChange: (branch: string) => void;
  /** Adds "All branches" on top, for screens that can show the whole group. */
  withAll?: boolean;
}

export function BranchSelect({ branches, value, onChange, withAll = false }: BranchSelectProps) {
  return (
    <div className="relative">
      <select
        aria-label={strings.branchFilter}
        value={value}
        onChange={({ target }) => onChange(target.value)}
        className="cursor-pointer appearance-none rounded-md border border-line-strong bg-surface-card py-2 pr-9 pl-4 font-semibold hover:border-teal-400"
      >
        {withAll && <option value={ALL_BRANCHES}>{strings.allBranches}</option>}
        {branches?.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
        aria-hidden="true"
      />
    </div>
  );
}
