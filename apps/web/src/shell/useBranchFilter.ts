import { useGetBranches, type Branch } from '@hospimind/contracts';
import { useSearchParams } from 'react-router';
import { ALL_BRANCHES } from './BranchSelect';

export interface BranchFilter {
  /** Not known until the list has loaded. */
  branches: Branch[] | undefined;
  /** A branch id, or "all". Pass it to the API. */
  branch: string;
  /** The branch in words. Nothing for the whole group. */
  branchName: string | undefined;
  setBranch: (branch: string) => void;
}

/**
 * The branch filter of a screen that can also show the whole group. It is kept in the address
 * (?branch=kadapa), so a reload or a shared link shows the same view.
 */
export function useBranchFilter(): BranchFilter {
  const [params, setParams] = useSearchParams();
  const { data: branches } = useGetBranches();
  const asked = params.get('branch') ?? ALL_BRANCHES;
  const branchName = branches?.find(({ id }) => id === asked)?.name;
  return {
    branches,
    // An unknown branch in the address shows the whole group, once the list is there to check it.
    branch: branches && !branchName ? ALL_BRANCHES : asked,
    branchName,
    setBranch: (next) => setParams(next === ALL_BRANCHES ? {} : { branch: next }),
  };
}
