/** Referral CRM (09). */
import { addDays, formatDayMonth, percentOf, toIstIso } from '@hospimind/domain';
import type { DriftRisk, KpiSet, Referrer, VisitPlanResponse, WeekCount } from '@hospimind/contracts';
import { sum, sumBy } from '../money';
import { splitByWeight } from '../random';
import type { BranchId } from '../seed/branches';
import {
  DRIFT_RISKS,
  LOCAL_DRIFT_RISKS,
  LOCAL_REFERRERS,
  OTHER_REFERRERS,
  TOP_REFERRERS,
  WEEKLY_REFERRALS,
} from '../seed/referrals';
import { branchesFor, type World } from '../world';
import { billedInLastDays } from './revenue';

/** The referral numbers cover the last 8 days, so they hold on any day of the month. */
const WINDOW_DAYS = 8;
/** How many names each list shows, as in the design. */
const TOP_COUNT = 6;
const DRIFT_COUNT = 3;

interface Totals {
  referrals: number;
  admitted: number;
  revenuePaise: number;
  activeReferrers: number;
  driftRisk: number;
}

function totalsFor(branchIds: readonly BranchId[]): Totals {
  const top = TOP_REFERRERS.filter((item) => branchIds.includes(item.branchId));
  const rest = branchIds.map((id) => OTHER_REFERRERS[id]);
  return {
    referrals: sumBy(top, (item) => item.referrals) + sumBy(rest, (item) => item.referrals),
    admitted: sumBy(top, (item) => item.admitted) + sumBy(rest, (item) => item.admitted),
    revenuePaise: sumBy(top, (item) => item.revenuePaise) + sumBy(rest, (item) => item.revenuePaise),
    activeReferrers: sumBy(rest, (item) => item.activeReferrers),
    driftRisk:
      DRIFT_RISKS.filter((item) => branchIds.includes(item.branchId)).length +
      sumBy(rest, (item) => item.driftRisk),
  };
}

export function getReferralSummary(world: World, branch?: string): KpiSet {
  const branches = branchesFor(world, branch);
  const totals = totalsFor(branches.map((item) => item.id));
  // Past billing is only kept for the group, so a branch gets its share of today's billing.
  const today = sumBy(world.branches, (item) => item.revenueTodayPaise);
  const billed =
    (billedInLastDays(world, WINDOW_DAYS) * sumBy(branches, (item) => item.revenueTodayPaise)) / today;
  return {
    asOf: toIstIso(world.clock.now()),
    scopeLabel: branches.length === world.branches.length ? 'All branches' : (branches[0]?.name ?? ''),
    kpis: [
      {
        id: 'referrals',
        label: 'Referrals',
        value: totals.referrals,
        unit: 'count',
        caption: `last ${WINDOW_DAYS} days`,
        trend: WEEKLY_REFERRALS,
        tone: 'default',
        ai: false,
      },
      {
        id: 'admitted',
        label: 'Became IP',
        value: totals.admitted,
        unit: 'count',
        caption: `${Math.round(percentOf(totals.admitted, totals.referrals))}% conversion`,
        tone: 'default',
        ai: false,
      },
      {
        id: 'revenue',
        label: 'Referral revenue',
        value: totals.revenuePaise,
        unit: 'paise',
        caption: `${Math.round(percentOf(totals.revenuePaise, billed))}% of billing`,
        trend: [0.88, 0.97, 1.02, 1.08, 1.21, 1.3, 1.42],
        tone: 'default',
        ai: false,
      },
      {
        id: 'activeReferrers',
        label: 'Active referrers',
        value: totals.activeReferrers,
        unit: 'count',
        caption: 'sent 1+ in 90 days',
        tone: 'default',
        ai: false,
      },
      {
        id: 'drift',
        label: 'Likely to drift',
        value: totals.driftRisk,
        unit: 'count',
        caption: 'no referral expected next month',
        tone: totals.driftRisk > 0 ? 'warning' : 'default',
        ai: true,
      },
    ],
  };
}

/** Highest revenue first. */
export function getTopReferrers(world: World, branch?: string): Referrer[] {
  const ids = new Set(branchesFor(world, branch).map((item) => item.id));
  return [...TOP_REFERRERS, ...LOCAL_REFERRERS]
    .filter((item) => ids.has(item.branchId))
    .sort((a, b) => b.revenuePaise - a.revenuePaise)
    .slice(0, TOP_COUNT)
    .map(({ id, name, type, area, referrals, admitted, revenuePaise, trend }) => ({
      id,
      name,
      type,
      area,
      referrals,
      admitted,
      revenuePaise,
      trend,
    }));
}

/** Highest risk first. */
export function getDriftRisk(world: World, branch?: string): DriftRisk[] {
  const ids = new Set(branchesFor(world, branch).map((item) => item.id));
  return [...DRIFT_RISKS, ...LOCAL_DRIFT_RISKS]
    .filter((item) => ids.has(item.branchId))
    .sort((a, b) => b.riskPct - a.riskPct)
    .slice(0, DRIFT_COUNT)
    .map(({ id, name, area, note, noteDaysAgo, riskPct }) => ({
      id,
      name,
      area,
      note:
        noteDaysAgo === undefined
          ? note
          : `${note} ${formatDayMonth(addDays(world.openedAt, -noteDaysAgo))}.`,
      riskPct,
    }));
}

/** The plan, when at least one of its stops is a referrer of this branch. */
export function getVisitPlan(world: World, branch?: string): VisitPlanResponse {
  const { visitPlan } = world;
  const here = branchesFor(world, branch).some((item) => visitPlan.branchIds.includes(item.id));
  return { plan: here ? visitPlan : null };
}

export function getWeeklyReferrals(world: World, branch?: string): WeekCount[] {
  const selected = branchesFor(world, branch);
  const weights = world.branches.map((item) => totalsFor([item.id]).referrals);
  return WEEKLY_REFERRALS.map((count, week) => {
    const parts = splitByWeight(count, weights);
    const here = world.branches.map((item, index) => (selected.includes(item) ? (parts[index] ?? 0) : 0));
    return { label: `W${week + 1}`, count: sum(here) };
  });
}
