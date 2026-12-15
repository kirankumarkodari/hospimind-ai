export const PERMISSIONS = [
  'dashboard.view',
  'alerts.act',
  'beds.view',
  'beds.plan.accept',
  'revenue.view',
  'claims.fix',
  'workforce.view',
  'workforce.roster.send',
  'approvals.view',
  'approvals.decide',
  'referrals.view',
  'referrals.visits.send',
  'ai.ask',
  'exports.request',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** The parts of GET /me that decide access. */
export interface Principal {
  permissions: readonly string[];
  /** Branch ids, or ["*"] for every branch. */
  branchScope: readonly string[];
}

export type Can = (permission: Permission, branch?: string) => boolean;

/**
 * Builds the `can(permission, branch)` check for the signed-in user.
 * Pass a branch id for branch actions. "all" needs access to every branch.
 * With no branch, only the permission itself is checked.
 */
export function createCan(principal: Principal | null | undefined): Can {
  return (permission, branch) => {
    if (!principal?.permissions.includes(permission)) return false;
    return branch === undefined || inScope(principal.branchScope, branch);
  };
}

function inScope(scope: readonly string[], branch: string): boolean {
  return scope.includes('*') || (branch !== 'all' && scope.includes(branch));
}
