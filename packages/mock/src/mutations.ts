/** Every change the mock API can make. Each one mirrors a POST in the contract. */
import { COMING_SOON, SUBMIT_CLAIM, toIstIso } from '@hospimind/domain';
import type {
  Action,
  Alert,
  Approval,
  BedPlan,
  BulkApproveRequest,
  BulkApproveResult,
  ClaimActionRequest,
  ClaimRisk,
  DecisionRequest,
  ExportJob,
  Insight,
  RosterSuggestion,
  RunActionRequest,
  VisitPlan,
} from '@hospimind/contracts';
import { MockApiError } from './errors';
import { sumBy } from './money';
import type { ApprovalState } from './seed/approvals';
import { getApprovalPatterns, toApproval } from './selectors/approvals';
import { allAlerts, getBedPlan } from './selectors/operations';
import { getRosterSuggestions } from './selectors/workforce';
import type { World } from './world';

function mustFind<T>(item: T | undefined, what: string): T {
  if (item === undefined) throw new MockApiError(404, `${what} not found`);
  return item;
}

export function acceptBedPlan(world: World, planId: string): BedPlan {
  const plan = mustFind(
    world.bedPlans.find((item) => item.id === planId),
    'Bed plan',
  );
  if (plan.status === 'suggested') {
    for (const { bedId, to } of plan.changes) {
      const bed = mustFind(
        world.beds.find((item) => item.id === bedId),
        'Bed',
      );
      // A different patient (or none) is in this bed now, so the old patient's details go.
      Object.assign(bed, {
        status: to,
        dischargePct: null,
        note: undefined,
        blocker: undefined,
        summary: undefined,
      });
    }
    const branch = world.branches.find((item) => item.id === plan.branchId);
    if (branch?.erWaiting) branch.erWaiting = Math.max(0, branch.erWaiting - plan.erAdmissions);
    plan.status = 'accepted';
  }
  return mustFind(getBedPlan(world, plan.branchId).plan ?? undefined, 'Bed plan');
}

const RISK_AFTER_FIX_PCT = 10;

/** A fix makes the claim ready to submit; "submit" then sends it to the payer. */
export function applyClaimAction(world: World, claimId: string, { fixKey }: ClaimActionRequest): ClaimRisk {
  const claim = mustFind(
    world.claims.find((item) => item.id === claimId),
    'Claim',
  );
  if (claim.status === 'submitted') throw new MockApiError(409, 'Claim already submitted');
  if (claim.fix.key !== fixKey) {
    throw new MockApiError(
      422,
      'Wrong fix for this claim',
      `The next step for ${claim.claimNo} is "${claim.fix.label}".`,
    );
  }
  if (fixKey === SUBMIT_CLAIM) {
    claim.status = 'submitted';
  } else {
    claim.status = 'fixed';
    claim.riskPct = RISK_AFTER_FIX_PCT;
    claim.reason = 'All documents present';
    claim.fix = { key: SUBMIT_CLAIM, label: 'Submit' };
  }
  return { ...claim, fix: { ...claim.fix } };
}

function decide(world: World, item: ApprovalState, decision: DecisionRequest['decision']): void {
  item.status = decision === 'approve' ? 'approved' : 'declined';
  item.decidedAt = toIstIso(world.clock.now());
}

export function decideApproval(world: World, approvalId: string, { decision }: DecisionRequest): Approval {
  const item = mustFind(
    world.approvals.find((approval) => approval.id === approvalId),
    'Approval',
  );
  if (item.status !== 'pending')
    throw new MockApiError(409, 'Already decided', `${item.title} was already ${item.status}.`);
  decide(world, item, decision);
  return toApproval(world, item);
}

/** Approves only requests that pass every rule. "owner" limits it to the owner's queue. */
export function bulkApprove(world: World, { scope }: BulkApproveRequest): BulkApproveResult {
  const items = world.approvals.filter(
    (item) => item.status === 'pending' && item.passesPolicy && (scope === 'all' || item.needsOwner),
  );
  for (const item of items) decide(world, item, 'approve');
  return { approvedCount: items.length, amountPaise: sumBy(items, (item) => item.amountPaise ?? 0) };
}

export function sendRosterSuggestion(world: World, suggestionId: string): RosterSuggestion {
  const fix = mustFind(
    world.rosterFixes.find((item) => item.id === suggestionId),
    'Roster suggestion',
  );
  fix.status = 'sent';
  return mustFind(
    getRosterSuggestions(world).find((item) => item.id === suggestionId),
    'Roster suggestion',
  );
}

export function sendVisitPlan(world: World, planId: string): VisitPlan {
  if (world.visitPlan.id !== planId) throw new MockApiError(404, 'Visit plan not found');
  world.visitPlan.status = 'sent';
  return world.visitPlan;
}

function checkAction(actions: readonly Action[], { actionId }: RunActionRequest): void {
  const action = actions.find((item) => item.id === actionId);
  if (!action || action.kind !== 'command' || action.target === COMING_SOON) {
    throw new MockApiError(422, 'This action cannot be run');
  }
}

export function runAlertAction(world: World, alertId: string, request: RunActionRequest): Alert {
  const find = (): Alert =>
    mustFind(
      allAlerts(world).find((item) => item.id === alertId),
      'Alert',
    );
  const { action } = find();
  checkAction(action ? [action] : [], request);
  world.handled.add(alertId);
  return find();
}

export function runPatternAction(world: World, patternId: string, request: RunActionRequest): Insight {
  const find = (): Insight =>
    mustFind(
      getApprovalPatterns(world).find((item) => item.id === patternId),
      'Pattern',
    );
  checkAction(find().actions, request);
  world.handled.add(patternId);
  return find();
}

export function requestExport(world: World, kind: string): ExportJob {
  if (kind !== 'board-pack' && kind !== 'mis') throw new MockApiError(404, 'Export not found');
  world.exportCount += 1;
  return { id: `export-${world.exportCount}`, status: 'queued', message: 'Queued (demo)' };
}
