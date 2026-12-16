/** Command dashboard (04) and Beds & patient flow (05). */
import {
  addDays,
  addHours,
  DISCHARGE_LIKELY_PCT,
  DISCHARGE_VERY_LIKELY_PCT,
  formatLakhCrore,
  formatCount,
  formatWeekday,
  isNearlyFull,
  isOccupied,
  percentOf,
  SAFE_OCCUPANCY_PCT,
  toIstDate,
  toIstIso,
} from '@hospimind/domain';
import type {
  Alert,
  AlertList,
  BedBoard,
  BedPlanResponse,
  Branch,
  BranchRow,
  Forecast,
  IcuForecast,
  Kpi,
  KpiSet,
  LikelyDischarges,
  NetworkHealth,
} from '@hospimind/contracts';
import { sumBy } from '../money';
import type { BedState } from '../seed/beds';
import { BED_FORECAST, type BranchState } from '../seed/branches';
import { inHours, nextDeadline } from '../story';
import { bedsOf, branchesFor, countBeds, countIcu, findBranch, TRANSFER_PLAN_ID, type World } from '../world';
import { attendanceFor } from './workforce';

export function getBranches(world: World): Branch[] {
  return world.branches.map((branch) => ({
    id: branch.id,
    name: branch.name,
    city: branch.city,
    bedCapacity: bedsOf(world, branch.id).length,
    hasIcu: branch.icu !== null,
    isPilot: branch.isPilot,
  }));
}

export function isTransferAccepted(world: World): boolean {
  return world.bedPlans.some((plan) => plan.id === TRANSFER_PLAN_ID && plan.status === 'accepted');
}

/** Risk and reason follow the beds once the ICU transfer is accepted. */
function riskOf(world: World, branch: BranchState): Pick<BranchRow, 'risk' | 'mainReason'> {
  if (branch.id === 'nizampet' && isTransferAccepted(world)) {
    return { risk: 'medium', mainReason: '2 ICU patients moving to Kondapur' };
  }
  if (branch.id === 'kondapur') {
    const icu = countIcu(world, branch.id);
    return { risk: branch.risk, mainReason: `Can take ${icu ? icu.total - icu.occupied : 0} ICU transfers` };
  }
  return { risk: branch.risk, mainReason: branch.mainReason };
}

export function getBranchTable(world: World): BranchRow[] {
  return world.branches.map((branch) => {
    const beds = countBeds(bedsOf(world, branch.id));
    const icu = countIcu(world, branch.id);
    return {
      branchId: branch.id,
      name: branch.name,
      isPilot: branch.isPilot,
      beds: beds.total,
      occupied: beds.occupied,
      occupancyPct: percentOf(beds.occupied, beds.total),
      icuFree: icu ? icu.total - icu.occupied : null,
      critical: beds.critical,
      erWaiting: branch.erWaiting,
      revenueTodayPaise: branch.revenueTodayPaise,
      ...riskOf(world, branch),
    };
  });
}

export function getNetworkHealth(world: World): NetworkHealth {
  return {
    lastSyncMinutesAgo: world.lastSyncMinutesAgo,
    modelsLive: 35,
    branches: getBranchTable(world).map(({ branchId, name, occupancyPct, risk }) => ({
      branchId,
      name,
      occupancyPct,
      tone: risk === 'high' ? 'warning' : 'good',
    })),
  };
}

export function getDashboardSummary(world: World, branch?: string): KpiSet {
  const branches = branchesFor(world, branch);
  const whole = branches.length === world.branches.length;
  const perBranch = branches.map((item) => ({ item, beds: countBeds(bedsOf(world, item.id)) }));
  const total = sumBy(perBranch, ({ beds }) => beds.total);
  const occupied = sumBy(perBranch, ({ beds }) => beds.occupied);
  const critical = sumBy(perBranch, ({ beds }) => beds.critical);
  const criticalBranches = perBranch.filter(({ beds }) => beds.critical > 0).length;
  const newCritical = sumBy(branches, (item) => item.newCritical);
  const hasEr = branches.some((item) => item.erWaiting !== null);
  const staff = attendanceFor(world, branches);
  const present = sumBy(staff, (row) => row.present);
  const rostered = sumBy(staff, (row) => row.rostered);
  const revenue = sumBy(branches, (item) => item.revenueTodayPaise);
  const target = sumBy(branches, (item) => item.revenueTargetPaise);

  const kpis: Kpi[] = [
    {
      id: 'occupancy',
      label: 'Occupancy',
      value: Math.round(percentOf(occupied, total)),
      unit: 'percent',
      caption: `${formatCount(occupied)} of ${formatCount(total)} beds`,
      trend: [76, 78, 80, 79, 82, 83, 81],
      tone: 'default',
      ai: false,
    },
    {
      id: 'critical',
      label: 'Critical now',
      value: critical,
      unit: 'count',
      caption: whole
        ? `across ${criticalBranches} branches · ${newCritical} new`
        : `${newCritical} new today`,
      trend: [7, 8, 6, 9, 8, 10, 9],
      tone: 'warning',
      ai: false,
    },
    {
      id: 'erWaiting',
      label: 'ER waiting',
      value: sumBy(branches, (item) => item.erWaiting ?? 0),
      unit: 'count',
      caption: hasEr ? 'avg 16 min to triage' : 'no emergency room here',
      trend: [18, 21, 26, 24, 33, 31, 29],
      tone: 'default',
      ai: false,
    },
    {
      id: 'staffPresent',
      label: 'Staff present',
      value: Math.round(percentOf(present, rostered)),
      unit: 'percent',
      caption: `${formatCount(present)} of ${formatCount(rostered)}`,
      trend: [92, 93, 95, 94, 93, 95, 94],
      tone: 'default',
      ai: false,
    },
    {
      id: 'revenueToday',
      label: 'Revenue today',
      value: revenue,
      unit: 'paise',
      caption: `${Math.round(percentOf(revenue, target))}% of ${formatLakhCrore(target)} target`,
      trend: [58, 61, 64, 60, 66, 64, 62.5],
      tone: 'default',
      ai: false,
    },
    {
      id: 'claimsAtRisk',
      label: 'Claims at risk',
      value: sumBy(branches, (item) => item.claimsOver30DaysPaise),
      unit: 'paise',
      caption: 'pending over 30 days',
      trend: [2.4, 2.3, 2.2, 2.1, 2.1, 2, 1.9],
      tone: 'default',
      ai: false,
    },
  ];
  return {
    asOf: toIstIso(world.clock.now()),
    scopeLabel: whole ? 'All branches' : (branches[0]?.name ?? ''),
    kpis,
  };
}

export function getBedForecast(world: World, branch?: string, days = 7): Forecast {
  const beds = countBeds(branchesFor(world, branch).flatMap((item) => bedsOf(world, item.id)));
  const groupOccupied = countBeds(world.beds).occupied;
  const share = percentOf(beds.occupied, groupOccupied) / 100;
  const range = Math.max(1, Math.round(BED_FORECAST.range * share));
  const { values } = BED_FORECAST;
  const expected = Array.from({ length: days }, (_, day) =>
    day === 0 ? beds.occupied : Math.round((values[day % values.length] ?? 0) * share),
  );
  const peak = Math.max(...expected);
  const safeLimit = Math.floor((beds.total * SAFE_OCCUPANCY_PCT) / 100);
  return {
    title: `Bed demand forecast · next ${days} days`,
    subtitle: `${branch && branch !== 'all' ? findBranch(world, branch).name : 'Group'} beds occupied · shaded band = likely range`,
    safeLimit,
    safeLimitLabel: `Safe limit ${safeLimit} (${SAFE_OCCUPANCY_PCT}%)`,
    points: expected.map((value, day) => {
      const date = addDays(world.clock.now(), day);
      return {
        label: formatWeekday(date),
        date: toIstDate(date),
        value,
        low: value - range,
        high: value + range,
        isPeak: value === peak && expected.indexOf(peak) === day,
      };
    }),
    note: BED_FORECAST.note,
  };
}

export function getAlerts(world: World, branch?: string): AlertList {
  const scope = new Set<string>(branchesFor(world, branch).map((item) => item.id));
  const items = allAlerts(world).filter((alert) => scope.has(alert.branchId ?? ''));
  return {
    urgentCount: items.filter((alert) => alert.severity === 'urgent' && alert.status === 'open').length,
    items,
  };
}

export function allAlerts(world: World): Alert[] {
  const icu = countIcu(world, 'nizampet');
  const icuPct = icu ? percentOf(icu.occupied, icu.total) : 0;
  const icuTight = icu !== null && isNearlyFull(icu.occupied, icu.total);
  const status = (id: string): Alert['status'] => (world.handled.has(id) ? 'done' : 'open');
  return [
    {
      id: 'alert-nizampet-icu',
      branchId: 'nizampet',
      title: `Nizampet ICU ${Math.round(icuPct)}% full`,
      why: icuTight
        ? `2 admissions expected from ER by ${inHours(world.openedAt, 2.5)}, only 1 discharge likely today.`
        : '2 stable patients are moving to Kondapur. Their beds are being cleaned.',
      confidenceLabel: '91%',
      severity: icuTight ? 'urgent' : 'info',
      status: status('alert-nizampet-icu'),
      action: icuTight
        ? { id: 'alert-desk', label: 'Alert desk', kind: 'command', target: 'alerts.run', style: 'primary' }
        : undefined,
    },
    {
      id: 'alert-kadapa-cath',
      branchId: 'kadapa',
      title: 'Kadapa cath lab delay 35 min',
      why: `2 procedures waiting, on-call doctor in OT till ${inHours(world.openedAt, 1)}.`,
      confidenceLabel: '87%',
      severity: 'urgent',
      status: status('alert-kadapa-cath'),
      action: {
        id: 'call-doctor',
        label: 'Call doctor',
        kind: 'command',
        target: 'alerts.run',
        style: 'primary',
      },
    },
    {
      id: 'alert-kukatpally-roster',
      branchId: 'kukatpally',
      title: 'Kukatpally night roster short',
      why: '3 nurses on leave, float pool at Kondapur has 2 free.',
      confidenceLabel: 'High',
      severity: 'watch',
      status: status('alert-kukatpally-roster'),
    },
  ];
}

// ---- Beds ----

function goesHomeToday(bed: BedState): boolean {
  return (
    isOccupied(bed.status) &&
    (bed.status === 'dischargeDue' || (bed.dischargePct ?? 0) >= DISCHARGE_LIKELY_PCT)
  );
}

function veryLikelyHome(bed: BedState): boolean {
  return (
    goesHomeToday(bed) &&
    (bed.status === 'dischargeDue' || (bed.dischargePct ?? 0) >= DISCHARGE_VERY_LIKELY_PCT)
  );
}

export function getBedBoard(world: World, branchId: string): BedBoard {
  const branch = findBranch(world, branchId);
  const beds = bedsOf(world, branch.id);
  const counts = countBeds(beds);
  const icu = countIcu(world, branch.id);
  const kpis: Kpi[] = [
    {
      id: 'occupied',
      label: 'Occupied',
      value: counts.occupied,
      total: counts.total,
      unit: 'count',
      caption: `${Math.round(percentOf(counts.occupied, counts.total))}% · ${branch.name}`,
      trend: [74, 77, 76, 81, 83, 82, 82],
      tone: 'default',
      ai: false,
    },
    {
      id: 'free',
      label: 'Free now',
      value: counts.free,
      unit: 'count',
      caption: `${counts.cleaning} more being cleaned`,
      tone: 'default',
      ai: false,
    },
    {
      id: 'dischargesToday',
      label: 'Discharges today',
      value: beds.filter(goesHomeToday).length,
      unit: 'count',
      caption: `${beds.filter(veryLikelyHome).length} very likely before ${nextDeadline(world.clock.now())}`,
      tone: 'default',
      ai: true,
    },
    {
      id: 'icuDemand',
      label: 'ICU demand 24h',
      value: branch.icu?.demand24h ?? 0,
      unit: 'count',
      prefix: branch.icu?.demand24h ? '+' : undefined,
      caption: icu ? `${icu.free} free, ${icu.cleaning} being cleaned` : 'no ICU at this branch',
      tone: icu && branch.icu && branch.icu.demand24h > icu.free ? 'warning' : 'default',
      ai: true,
    },
    {
      id: 'turnaround',
      label: 'Bed turnaround',
      value: branch.bedTurnaroundMinutes,
      unit: 'minutes',
      caption: 'target 45 min',
      trend: [12, 9, 7, 4, 3, 2, 0].map((extra) => branch.bedTurnaroundMinutes + extra),
      tone: branch.bedTurnaroundMinutes > 45 ? 'caution' : 'default',
      ai: false,
    },
  ];
  return {
    branchId: branch.id,
    branchName: branch.name,
    totalBeds: counts.total,
    sourceLabel: `from HIS ADT, ${world.lastSyncMinutesAgo} min ago`,
    kpis,
    units: world.units
      .filter((unit) => unit.branchId === branch.id)
      .map((unit) => {
        const unitBeds = bedsOf(world, branch.id, unit.id);
        const unitCounts = countBeds(unitBeds);
        return {
          id: unit.id,
          name: unit.name,
          kind: unit.kind,
          capacity: unitCounts.total,
          occupied: unitCounts.occupied,
          critical: unitCounts.critical,
          beds: unitBeds.map((bed) => ({
            id: bed.id,
            label: bed.label,
            status: bed.status,
            dischargeProbabilityPct: isOccupied(bed.status) ? bed.dischargePct : null,
            note: bed.note,
          })),
        };
      }),
  };
}

export function getBedPlan(world: World, branchId: string): BedPlanResponse {
  const branch = findBranch(world, branchId);
  const plan = world.bedPlans.find((item) => item.branchId === branch.id);
  if (!plan) return { plan: null };
  const { id, status, title, steps, why, confidencePct } = plan;
  return { plan: { id, status, title, steps, why, confidencePct } };
}

export function getIcuForecast(world: World, branchId: string, hours = 24): IcuForecast {
  const branch = findBranch(world, branchId);
  const icu = countIcu(world, branch.id);
  if (!branch.icu || !icu) return { points: [], note: `${branch.name} has no ICU.` };

  // Beds gained or lost since the forecast was made shift every later point too.
  const change = icu.occupied - (branch.icu.next24h[0] ?? icu.occupied);
  const now = world.clock.now();
  const { next24h, fullAt } = branch.icu;
  const points = next24h
    .map((expected, index) => ({ hour: index * 4, expected }))
    // From `fullAt` every bed is in use, so the chart agrees with "full by Wed 2 PM" at any time of day.
    .map(({ hour, expected }) => ({
      hour,
      expected: fullAt && hour > 0 && addHours(now, hour) >= fullAt ? icu.total : expected,
    }))
    .filter(({ hour }) => hour <= hours)
    .map(({ hour, expected }) => ({
      label: hour === 0 ? 'Now' : `+${hour}h`,
      occupied: Math.min(icu.total, Math.max(0, expected + change)),
      capacity: icu.total,
    }));

  const kondapur = countIcu(world, 'kondapur');
  const eased = branch.id === 'nizampet' && isTransferAccepted(world);
  const own = eased ? 'ICU eased by the transfer to Kondapur.' : branch.icu.note;
  const help =
    kondapur && branch.id !== 'kondapur'
      ? ` Kondapur has ${kondapur.total - kondapur.occupied} ICU beds free.`
      : '';
  return { points, note: own + help };
}

const PANEL_ROWS = 4;

export function getLikelyDischarges(world: World, branchId: string): LikelyDischarges {
  const leaving = bedsOf(world, findBranch(world, branchId).id).filter(goesHomeToday);
  const waitingOn = new Map<string, number>();
  for (const { blocker } of leaving) {
    if (blocker && blocker !== 'bill ready') waitingOn.set(blocker, (waitingOn.get(blocker) ?? 0) + 1);
  }
  const [top] = [...waitingOn].sort((a, b) => b[1] - a[1]);
  return {
    items: leaving
      .filter((bed) => bed.dischargePct !== null)
      .sort((a, b) => (b.dischargePct ?? 0) - (a.dischargePct ?? 0))
      .slice(0, PANEL_ROWS)
      .map((bed) => ({
        bedLabel: bed.label,
        summary: bed.summary ?? 'Ready to go home',
        probabilityPct: bed.dischargePct ?? 0,
        blocker: bed.blocker ?? 'doctor round',
      })),
    mainBlocker: top
      ? `Main blocker today: ${top[0]} (${top[1]} ${top[1] === 1 ? 'patient' : 'patients'}).${top[0] === 'insurer approval' ? ' Billing alerted.' : ''}`
      : undefined,
  };
}
