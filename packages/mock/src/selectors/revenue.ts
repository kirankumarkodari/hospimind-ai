/** Revenue & claims (06). */
import {
  addDays,
  CLAIM_FLAG_PCT,
  formatCount,
  formatCrore,
  formatDayMonth,
  formatLakhCrore,
  percentOf,
  roundTo,
  toIstIso,
} from '@hospimind/domain';
import type { ClaimRisk, Kpi, KpiSet, PeriodParameter, RevenueProjection } from '@hospimind/contracts';
import { sumBy } from '../money';
import { LEAKAGE, PAST_DAYS, PAYERS, REVENUE } from '../seed/revenue';
import { countBeds, type World } from '../world';

interface Day {
  billedPaise: number;
  occupiedBeds: number;
}

/** 1 Dec up to now. Today comes from the live branches and beds. */
function daysSoFar(world: World): Day[] {
  return [
    ...PAST_DAYS,
    {
      billedPaise: sumBy(world.branches, (branch) => branch.revenueTodayPaise),
      occupiedBeds: countBeds(world.beds).occupied,
    },
  ];
}

export function billedThisMonth(world: World): number {
  return sumBy(daysSoFar(world), (day) => day.billedPaise);
}

/** Open claims that are likely to be rejected. Fixed and submitted claims drop out. */
export function flaggedClaims(world: World): ClaimRisk[] {
  return world.claims.filter((claim) => claim.status === 'open' && claim.riskPct >= CLAIM_FLAG_PCT);
}

const PERIODS: Record<PeriodParameter, { label: string; days: (all: Day[]) => Day[] }> = {
  today: { label: 'Billed today', days: (all) => all.slice(-1) },
  week: { label: 'Billed in 7 days', days: (all) => all.slice(-7) },
  month: { label: 'Billed this month', days: (all) => all },
};

export function getRevenueSummary(world: World, period: PeriodParameter = 'month'): KpiSet {
  const { label, days: pick } = PERIODS[period];
  const days = pick(daysSoFar(world));
  const billed = sumBy(days, (day) => day.billedPaise);
  const pace = days.length * sumBy(world.branches, (branch) => branch.revenueTargetPaise);
  const bedDays = sumBy(days, (day) => day.occupiedBeds);
  // Average revenue per occupied bed per day, to the nearest ₹10.
  const arpob = Math.round(billed / bedDays / 1000) * 1000;
  const arpobChange = roundTo(percentOf(arpob - REVENUE.novemberArpobPaise, REVENUE.novemberArpobPaise), 1);
  const flagged = flaggedClaims(world);
  const november = period === 'month' ? ` · Nov ${formatLakhCrore(REVENUE.novemberPaise)}` : '';

  const kpis: Kpi[] = [
    {
      id: 'billed',
      label,
      value: billed,
      unit: 'paise',
      caption: `${Math.round(percentOf(billed, pace))}% of pace${november}`,
      trend: daysSoFar(world).map((_, index, all) =>
        sumBy(all.slice(0, index + 1), (day) => day.billedPaise),
      ),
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
      caption: `${arpobChange >= 0 ? '+' : ''}${arpobChange}% vs November`,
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
  const projected = billedThisMonth(world) + REVENUE.remainingForecastPaise;
  const target = REVENUE.monthTargetPaise;
  return { projected, target, gap: target - projected };
}

export function getRevenueProjection(world: World): RevenueProjection {
  const days = daysSoFar(world);
  const billed = billedThisMonth(world);
  const { projected, target, gap } = projectedMonth(world);
  const flagged = flaggedClaims(world).length;
  const unbilled = LEAKAGE.find((item) => item.id === 'unbilled')?.amountPaise ?? 0;
  const perDay = REVENUE.remainingForecastPaise / (REVENUE.daysInMonth - days.length);
  const firstDay = addDays(world.clock.now(), 1 - days.length);

  const lever =
    flagged > 0
      ? `clear the ${flagged} high-risk ${flagged === 1 ? 'claim' : 'claims'} and the ${formatLakhCrore(unbilled)} unbilled ICU items this week`
      : `bill the ${formatLakhCrore(unbilled)} unbilled ICU items this week`;
  return {
    title: 'December month-end projection',
    targetPaise: target,
    projectedPaise: projected,
    rangePaise: REVENUE.forecastRangePaise,
    points: Array.from({ length: REVENUE.daysInMonth }, (_, index) => {
      const day = index + 1;
      const isPast = day <= days.length;
      return {
        label: formatDayMonth(addDays(firstDay, index)),
        actualPaise: isPast ? sumBy(days.slice(0, day), (item) => item.billedPaise) : null,
        // Today is in both lines, so the dashed line starts where the solid one ends.
        forecastPaise: day < days.length ? null : Math.round(billed + perDay * (day - days.length)),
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
