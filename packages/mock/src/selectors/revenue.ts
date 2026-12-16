/** Revenue & claims (06). */
import {
  addDays,
  CLAIM_FLAG_PCT,
  formatCount,
  formatCrore,
  formatDayMonth,
  formatLakhCrore,
  formatMonth,
  formatMonthLong,
  istCalendar,
  percentOf,
  roundTo,
  toIstIso,
} from '@hospimind/domain';
import type { ClaimRisk, Kpi, KpiSet, PeriodParameter, RevenueProjection } from '@hospimind/contracts';
import { sumBy } from '../money';
import { LEAKAGE, PAYERS, REVENUE, USUAL_DAYS } from '../seed/revenue';
import { countBeds, type World } from '../world';

interface Day {
  billedPaise: number;
  occupiedBeds: number;
}

/** The last `count` days, ending today. Today comes from the live branches and beds. */
function lastDays(world: World, count: number): Day[] {
  const today = istCalendar(world.clock.now()).weekday;
  const past = Array.from({ length: count - 1 }, (_, index) => {
    const daysAgo = count - 1 - index;
    return USUAL_DAYS[(((today - daysAgo) % 7) + 7) % 7] ?? USUAL_DAYS[0];
  });
  return [
    ...past,
    {
      billedPaise: sumBy(world.branches, (branch) => branch.revenueTodayPaise),
      occupiedBeds: countBeds(world.beds).occupied,
    },
  ];
}

/** The 1st of this month up to now. */
function daysSoFar(world: World): Day[] {
  return lastDays(world, istCalendar(world.clock.now()).day);
}

export function billedInLastDays(world: World, count: number): number {
  return sumBy(lastDays(world, count), (day) => day.billedPaise);
}

/** Open claims that are likely to be rejected. Fixed and submitted claims drop out. */
export function flaggedClaims(world: World): ClaimRisk[] {
  return world.claims.filter((claim) => claim.status === 'open' && claim.riskPct >= CLAIM_FLAG_PCT);
}

const PERIODS: Record<PeriodParameter, { label: string; days: (world: World) => Day[] }> = {
  today: { label: 'Billed today', days: (world) => lastDays(world, 1) },
  week: { label: 'Billed in 7 days', days: (world) => lastDays(world, 7) },
  month: { label: 'Billed this month', days: daysSoFar },
};

export function getRevenueSummary(world: World, period: PeriodParameter = 'month'): KpiSet {
  const { label, days: pick } = PERIODS[period];
  const days = pick(world);
  const billed = sumBy(days, (day) => day.billedPaise);
  const pace = days.length * sumBy(world.branches, (branch) => branch.revenueTargetPaise);
  const bedDays = sumBy(days, (day) => day.occupiedBeds);
  // Average revenue per occupied bed per day, to the nearest ₹10.
  const arpob = Math.round(billed / bedDays / 1000) * 1000;
  const arpobChange = roundTo(percentOf(arpob - REVENUE.lastMonthArpobPaise, REVENUE.lastMonthArpobPaise), 1);
  const flagged = flaggedClaims(world);
  const now = world.clock.now();
  const lastMonth = addDays(now, -istCalendar(now).day);
  const lastMonthBilled =
    period === 'month' ? ` · ${formatMonth(lastMonth)} ${formatLakhCrore(REVENUE.lastMonthPaise)}` : '';

  const kpis: Kpi[] = [
    {
      id: 'billed',
      label,
      value: billed,
      unit: 'paise',
      caption: `${Math.round(percentOf(billed, pace))}% of pace${lastMonthBilled}`,
      // The month so far is a running total. The shorter periods show each of the last 7 days.
      trend:
        period === 'month'
          ? days.map((_, index) => sumBy(days.slice(0, index + 1), (day) => day.billedPaise))
          : lastDays(world, 7).map((day) => day.billedPaise),
      tone: 'default',
      ai: false,
    },
    {
      id: 'collectedToday',
      label: 'Collected today',
      value: sumBy(REVENUE.collectedToday, (item) => item.paise),
      unit: 'paise',
      caption: REVENUE.collectedToday.map((item) => item.mode).join(', '),
      trend: [41, 44, 52, 47, 50, 46, 48.6],
      tone: 'default',
      ai: false,
    },
    {
      id: 'arpob',
      label: 'ARPOB',
      value: arpob,
      unit: 'paise',
      caption: `${arpobChange >= 0 ? '+' : ''}${arpobChange}% vs ${formatMonthLong(lastMonth)}`,
      trend: [10_120, 10_210, 10_300, 10_260, 10_400, 10_440, 10_520],
      tone: 'default',
      ai: false,
    },
    {
      id: 'claimsPending',
      label: 'Claims pending',
      value: sumBy(PAYERS, (payer) => payer.pendingPaise),
      unit: 'paise',
      caption: `${formatCount(sumBy(PAYERS, (payer) => payer.claims))} open claims`,
      trend: [7.1, 7, 6.8, 6.7, 6.5, 6.4, 6.2],
      tone: 'default',
      ai: false,
    },
    {
      id: 'rejectionRisk',
      label: 'Rejection risk',
      value: sumBy(flagged, (claim) => claim.amountPaise),
      unit: 'paise',
      caption: `${flagged.length} ${flagged.length === 1 ? 'claim' : 'claims'} flagged today`,
      tone: flagged.length > 0 ? 'warning' : 'good',
      ai: true,
    },
  ];
  return { asOf: toIstIso(world.clock.now()), scopeLabel: 'All branches', kpis };
}

export function projectedMonth(world: World): { projected: number; target: number; gap: number } {
  const { day, daysInMonth } = istCalendar(world.clock.now());
  const billed = sumBy(daysSoFar(world), (item) => item.billedPaise);
  const projected = Math.round(billed + REVENUE.expectedPerDayPaise * (daysInMonth - day));
  const target = Math.round((REVENUE.targetFor31DaysPaise * daysInMonth) / 31);
  return { projected, target, gap: target - projected };
}

export function getRevenueProjection(world: World): RevenueProjection {
  const now = world.clock.now();
  const days = daysSoFar(world);
  const billed = sumBy(days, (item) => item.billedPaise);
  const { projected, target, gap } = projectedMonth(world);
  const flagged = flaggedClaims(world).length;
  const unbilled = LEAKAGE.find((item) => item.id === 'unbilled')?.amountPaise ?? 0;
  const firstDay = addDays(now, 1 - days.length);
  const { daysInMonth } = istCalendar(now);

  const lever =
    flagged > 0
      ? `clear the ${flagged} high-risk ${flagged === 1 ? 'claim' : 'claims'} and the ${formatLakhCrore(unbilled)} unbilled ICU items this week`
      : `bill the ${formatLakhCrore(unbilled)} unbilled ICU items this week`;
  return {
    title: `${formatMonthLong(now)} month-end projection`,
    targetPaise: target,
    projectedPaise: projected,
    rangePaise: REVENUE.forecastRangePaise,
    points: Array.from({ length: daysInMonth }, (_, index) => {
      const day = index + 1;
      const isPast = day <= days.length;
      // Today is in both lines, so the dashed line starts where the solid one ends.
      const daysAhead = day - days.length;
      const forecast = daysAhead < 0 ? null : Math.round(billed + REVENUE.expectedPerDayPaise * daysAhead);
      // Nothing is uncertain today. The range grows evenly to its full width on the last day.
      const range = Math.round(
        (REVENUE.forecastRangePaise * Math.max(0, daysAhead)) / Math.max(1, daysInMonth - days.length),
      );
      return {
        label: formatDayMonth(addDays(firstDay, index)),
        actualPaise: isPast ? sumBy(days.slice(0, day), (item) => item.billedPaise) : null,
        forecastPaise: forecast,
        lowPaise: forecast === null ? null : forecast - range,
        highPaise: forecast === null ? null : forecast + range,
      };
    }),
    note:
      gap > 0
        ? `Likely ${formatCrore(gap)} short of target. Biggest lever: ${lever}.`
        : 'On track to reach the target.',
  };
}

export function getPayerSummary(world: World): KpiSet {
  const tiles = PAYERS.filter((payer) => payer.id !== 'others').map((payer): Kpi => {
    const paysFast = payer.avgDaysToPay < 30;
    return {
      id: payer.id,
      label: `${payer.name} pending`,
      value: payer.pendingPaise,
      unit: 'paise',
      caption: `${payer.claims} claims · ${
        paysFast
          ? `avg ${payer.avgDaysToPay} days to pay`
          : `${formatLakhCrore(payer.over60DaysPaise)} over 60 days`
      }`,
      tone: 'default',
      ai: false,
    };
  });
  const { now, expected } = REVENUE.denialRatePct;
  return {
    asOf: toIstIso(world.clock.now()),
    kpis: [
      ...tiles,
      {
        id: 'denialRate',
        label: 'Denial rate',
        value: expected,
        previousValue: now,
        unit: 'percent',
        caption: 'expected after AI checks, 90 days',
        tone: 'good',
        ai: true,
      },
    ],
  };
}
