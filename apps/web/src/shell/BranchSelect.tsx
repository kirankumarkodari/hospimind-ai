import type { Branch } from '@hospimind/contracts';
import { Select } from '@hospimind/ui-web';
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

export function BranchSelect({ branches = [], value, onChange, withAll = false }: BranchSelectProps) {
  const options = branches.map(({ id, name }) => ({ value: id, label: name }));
  return (
    <Select
      label={strings.branchFilter}
      options={withAll ? [{ value: ALL_BRANCHES, label: strings.allBranches }, ...options] : options}
      value={value}
      onChange={onChange}
    />
  );
}
