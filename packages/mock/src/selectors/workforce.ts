/** Workforce (07). */
import { formatPercent, percentOf, toIstIso } from '@hospimind/domain';
import type {
  AttendanceByCategory,
  AttendanceByCategoryItemsItem,
  AttentionItem,
  KpiSet,
  RosterSuggestion,
  StaffingForecast,
} from '@hospimind/contracts';
import { sum, sumBy } from '../money';
import { splitByWeight } from '../random';
import type { BranchId, BranchState } from '../seed/branches';
import {
  ATTENDANCE,
  ATTENTION,
  LATE_TODAY,
  ON_LEAVE,
  SHIFTS,
  STAFFING,
  type StaffingRow,
} from '../seed/workforce';
import { bedsOf, branchesFor, findBranch, type World } from '../world';

/** The branches' share of a group total. Shares of all branches always add up to the total. */
function shareOf(world: World, branches: readonly BranchState[], total: number): number {
  const parts = splitByWeight(
    total,
    world.branches.map((branch) => bedsOf(world, branch.id).length),
  );
  return sum(world.branches.map((branch, index) => (branches.includes(branch) ? (parts[index] ?? 0) : 0)));
}

export function attendanceFor(
  world: World,
  branches: readonly BranchState[],
): AttendanceByCategoryItemsItem[] {
  return ATTENDANCE.map(({ category, present, rostered }) => {
    const rosteredHere = shareOf(world, branches, rostered);
    // Splitting the absences, not the present count, keeps present ≤ rostered in every branch.
    return {
      category,
      rostered: rosteredHere,
      present: rosteredHere - shareOf(world, branches, rostered - present),
    };
  });
}

export function getAttendanceByCategory(world: World, branch?: string): AttendanceByCategory {
  return { shiftLabel: 'Morning shift', items: attendanceFor(world, branchesFor(world, branch)) };
}

function shortages(branches: readonly BranchState[]): { total: number; caption: string } {
  const missing: Record<StaffingRow['shortOf'], number> = { nurse: 0, GDA: 0, tech: 0 };
  for (const row of branches.flatMap((branch) => STAFFING[branch.id])) {
    missing[row.shortOf] += sum(row.deltas.map((delta) => Math.max(0, -delta)));
  }
  const parts = [
    missing.nurse > 0 && `${missing.nurse} ${missing.nurse === 1 ? 'nurse' : 'nurses'}`,
    missing.GDA > 0 && `${missing.GDA} GDA`,
    missing.tech > 0 && `${missing.tech} tech`,
  ].filter((part): part is string => Boolean(part));
  return { total: sum(Object.values(missing)), caption: parts.join(', ') || 'every unit is covered' };
}

export function getWorkforceSummary(world: World, branch?: string): KpiSet {
  const branches = branchesFor(world, branch);
  const ids = new Set<BranchId | null>(branches.map((item) => item.id));
  const staff = attendanceFor(world, branches);
  const present = sumBy(staff, (row) => row.present);
  const rostered = sumBy(staff, (row) => row.rostered);
  const leaveRequests = world.approvals.filter(
    (item) => item.type === 'leave' && item.status === 'pending' && ids.has(item.branchId),
  ).length;
  const gaps = shortages(branches);
  return {
    asOf: toIstIso(world.clock.now()),
    scopeLabel: branches.length === world.branches.length ? 'All branches' : (branches[0]?.name ?? ''),
    kpis: [
      {
        id: 'totalStaff',
        label: 'Total staff',
        value: rostered,
        unit: 'count',
        caption: 'rostered this shift',
        tone: 'default',
        ai: false,
      },
      {
        id: 'present',
        label: 'Present',
        value: present,
        unit: 'count',
        caption: `${formatPercent(percentOf(present, rostered), 1)} · face scan + geo-fence`,
        trend: [92, 92.6, 93.4, 93, 94.2, 93.8, 93.7],
        tone: 'default',
        ai: false,
      },
      {
        id: 'late',
        label: 'Late today',
        value: shareOf(world, branches, LATE_TODAY),
        unit: 'count',
        caption: 'auto-flagged over 10 min',
        trend: [47, 43, 40, 49, 42, 36, 38],
        tone: 'default',
        ai: false,
      },
      {
        id: 'onLeave',
        label: 'On leave',
        value: shareOf(world, branches, ON_LEAVE),
        unit: 'count',
        caption: `${leaveRequests} ${leaveRequests === 1 ? 'request' : 'requests'} pending`,
        tone: 'default',
        ai: false,
      },
      {
        id: 'gaps',
        label: 'Gaps next 24h',
        value: gaps.total,
        unit: 'count',
        caption: gaps.caption,
        tone: gaps.total > 0 ? 'warning' : 'default',
        ai: true,
      },
    ],
  };
}

/** For "all", shows the branch with the most shortages, as the design does. */
export function getStaffingForecast(world: World, branch?: string): StaffingForecast {
  const shown =
    branch === undefined || branch === 'all'
      ? world.branches.reduce((worst, item) =>
          shortages([item]).total > shortages([worst]).total ? item : worst,
        )
      : findBranch(world, branch);
  return {
    branchId: shown.id,
    branchName: shown.name,
    columns: SHIFTS,
    rows: STAFFING[shown.id].map(({ unit, deltas }) => ({ unit, deltas: [...deltas] })),
  };
}

export function getRosterSuggestions(world: World, branch?: string): RosterSuggestion[] {
  const ids = new Set(branchesFor(world, branch).map((item) => item.id));
  return world.rosterFixes
    .filter((fix) => ids.has(fix.branchId))
    .map(({ id, status, title, steps, why, confidencePct, sendToLabel }) => ({
      id,
      status,
      title,
      steps,
      why,
      confidencePct,
      sendToLabel,
    }));
}

export function getWorkforceAttention(world: World, branch?: string): AttentionItem[] {
  const ids = new Set(branchesFor(world, branch).map((item) => item.id));
  return ATTENTION.filter((item) => ids.has(item.branchId)).map(({ id, name, context, note, severity }) => ({
    id,
    name,
    context,
    note,
    severity,
  }));
}
