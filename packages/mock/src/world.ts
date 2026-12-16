import { fixedClock, isOccupied, PERMISSIONS, type Clock } from '@hospimind/domain';
import type { BedPlan, BedStatus, ClaimRisk, Me, VisitPlan } from '@hospimind/contracts';
import { MockApiError } from './errors';
import { createRandom, type Random } from './random';
import { seedApprovals, type ApprovalState } from './seed/approvals';
import { seedBeds, type BedState, type UnitState } from './seed/beds';
import { seedBranches, type BranchId, type BranchState } from './seed/branches';
import { seedVisitPlan } from './seed/referrals';
import { seedClaims } from './seed/revenue';
import { seedRosterFixes, type RosterFixState } from './seed/workforce';
import { icuFullLabel, inHours } from './story';

export interface BedPlanState extends BedPlan {
  branchId: BranchId;
  /** Applied together when the plan is accepted. */
  changes: { bedId: string; to: BedStatus }[];
  /** Patients who leave this branch's ER queue when the plan is accepted. */
  erAdmissions: number;
}

/** Everything the mock API can change. Fixed facts stay in `seed/`. */
export interface World {
  clock: Clock;
  /** The sample story is told from this moment. See story.ts. */
  openedAt: Date;
  /** Drives the live ticks only. */
  random: Random;
  me: Me;
  branches: BranchState[];
  units: UnitState[];
  beds: BedState[];
  bedPlans: BedPlanState[];
  claims: ClaimRisk[];
  approvals: ApprovalState[];
  rosterFixes: RosterFixState[];
  visitPlan: VisitPlan;
  /** Ids of alerts and patterns the user has already acted on. */
  handled: Set<string>;
  lastSyncMinutesAgo: number;
  exportCount: number;
}

export function createWorld(clock: Clock = fixedClock()): World {
  const openedAt = clock.now();
  const branches = seedBranches(openedAt);
  const { units, beds } = seedBeds(openedAt);
  return {
    clock,
    openedAt,
    random: createRandom(912),
    me: {
      userId: 'u-mohan',
      name: 'Mohan Rao',
      greetingName: 'Mohan garu',
      initials: 'MR',
      title: 'Group CEO',
      role: 'group_ceo',
      tenantId: 'sshh',
      tenantName: 'SSHH Group',
      branchScope: ['*'],
      permissions: [...PERMISSIONS],
    },
    branches,
    units,
    beds,
    bedPlans: seedBedPlans(beds, openedAt),
    claims: seedClaims(branches),
    approvals: seedApprovals(),
    rosterFixes: seedRosterFixes(),
    visitPlan: seedVisitPlan(openedAt),
    handled: new Set(),
    lastSyncMinutesAgo: 2,
    exportCount: 0,
  };
}

export const TRANSFER_PLAN_ID = 'plan-nizampet-transfer';

function seedBedPlans(beds: BedState[], openedAt: Date): BedPlanState[] {
  const icu = (branchId: BranchId, status: BedStatus): BedState[] =>
    beds
      .filter((bed) => bed.branchId === branchId && bed.unitId === 'icu-1' && bed.status === status)
      .slice(0, 2);
  const leaving = icu('nizampet', 'occupied');
  const arriving = icu('kondapur', 'free');

  return [
    {
      id: 'plan-kukatpally-er',
      branchId: 'kukatpally',
      status: 'suggested',
      title: 'ER chest-pain patient needs ICU. Free IC-11 now and step one stable patient down.',
      steps: [
        { order: 1, text: 'ER patient (waiting 42 min)', target: 'IC-11' },
        { order: 2, text: 'IC-07, stable 48 h', target: 'step-down 3B-13' },
        { order: 3, text: `Knee replacement at ${inHours(openedAt, 1.5)}`, target: '2A-09' },
      ],
      why: 'IC-07 vitals stable for 2 days, doctor note says "shift to ward". Keeps 1 ICU bed spare for the evening.',
      confidencePct: 88,
      changes: [
        { bedId: 'kukatpally:IC-11', to: 'occupied' },
        { bedId: 'kukatpally:IC-07', to: 'cleaning' },
        { bedId: 'kukatpally:3B-13', to: 'occupied' },
        { bedId: 'kukatpally:2A-09', to: 'reserved' },
      ],
      erAdmissions: 1,
    },
    {
      id: TRANSFER_PLAN_ID,
      branchId: 'nizampet',
      status: 'suggested',
      title: `Nizampet ICU will be full by ${icuFullLabel(openedAt)}. Move 2 stable patients to Kondapur.`,
      steps: leaving.map((bed, index) => ({
        order: index + 1,
        text: `${bed.label}, stable 48 h`,
        target: `Kondapur ${arriving[index]?.label ?? 'ICU'}`,
      })),
      why: 'Both patients have been stable for 2 days. Kondapur has ICU beds free and the nurses to staff them.',
      confidencePct: 91,
      changes: [
        ...leaving.map((bed) => ({ bedId: bed.id, to: 'cleaning' as const })),
        ...arriving.map((bed) => ({ bedId: bed.id, to: 'occupied' as const })),
      ],
      erAdmissions: 0,
    },
  ];
}

// ---- Lookups shared by selectors and mutations ----

/** Turns a `branch` query value into branches. "all" (or nothing) means every branch. */
export function branchesFor(world: World, branch: string | undefined): BranchState[] {
  return branch === undefined || branch === 'all' ? world.branches : [findBranch(world, branch)];
}

export function findBranch(world: World, id: string): BranchState {
  const branch = world.branches.find((item) => item.id === id);
  if (!branch) throw new MockApiError(404, 'Branch not found', `There is no branch "${id}".`);
  return branch;
}

export interface BedCounts {
  total: number;
  occupied: number;
  critical: number;
  cleaning: number;
  free: number;
  reserved: number;
}

export function countBeds(beds: readonly BedState[]): BedCounts {
  const having = (status: BedStatus): number => beds.filter((bed) => bed.status === status).length;
  return {
    total: beds.length,
    occupied: beds.filter((bed) => isOccupied(bed.status)).length,
    critical: having('critical'),
    cleaning: having('cleaning'),
    free: having('free'),
    reserved: having('reserved'),
  };
}

export function bedsOf(world: World, branchId: BranchId, unitId?: string): BedState[] {
  return world.beds.filter(
    (bed) => bed.branchId === branchId && (unitId === undefined || bed.unitId === unitId),
  );
}

/** ICU counts, or null when the branch has no ICU. */
export function countIcu(world: World, branchId: BranchId): BedCounts | null {
  const beds = bedsOf(world, branchId, 'icu-1');
  return beds.length > 0 ? countBeds(beds) : null;
}
