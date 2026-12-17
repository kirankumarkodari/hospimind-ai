/** Cross-screen totals from docs/mock-world.md, before and after the user acts. */
import {
  fixedClock,
  formatKpi,
  formatLakhCrore,
  formatWeekdayLong,
  istCalendar,
  SNAPSHOT_ISO,
  toIstDate,
} from '@hospimind/domain';
import type { Kpi } from '@hospimind/contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { askAi } from './ask';
import { rupees, sumBy } from './money';
import { acceptBedPlan, applyClaimAction, bulkApprove, decideApproval, runAlertAction } from './mutations';
import { createRandom, splitByWeight } from './random';
import { REFERRALS_BEFORE_W8, WEEKLY_REFERRALS } from './seed/referrals';
import { PAYERS } from './seed/revenue';
import { getApprovalsSummary, listApprovals } from './selectors/approvals';
import { getBriefing, getHomeSummary, getNotifications } from './selectors/home';
import {
  getAlerts,
  getBedBoard,
  getBedForecast,
  getBranchTable,
  getDashboardSummary,
  getIcuForecast,
  getLikelyDischarges,
} from './selectors/operations';
import {
  getDriftRisk,
  getReferralSummary,
  getTopReferrers,
  getVisitPlan,
  getWeeklyReferrals,
} from './selectors/referrals';
import { getPayerSummary, getRevenueProjection, getRevenueSummary } from './selectors/revenue';
import { getAttendanceByCategory, getStaffingForecast, getWorkforceSummary } from './selectors/workforce';
import { startTicks, tick } from './ticks';
import { countBeds, createWorld, type World } from './world';

let world: World;
beforeEach(() => {
  world = createWorld();
});

/** "81% | 583 of 720 beds": what a KPI tile shows. */
function tile(kpis: Kpi[], id: string): string {
  const kpi = kpis.find((item) => item.id === id);
  if (!kpi) throw new Error(`No KPI "${id}"`);
  return `${formatKpi(kpi)} | ${kpi.caption}`;
}
const dashboard = (branch?: string): Kpi[] => getDashboardSummary(world, branch).kpis;
const answer = (question: string): string => JSON.stringify(askAi(world, { question }).blocks);

describe('the snapshot', () => {
  it('is the same on every load', () => {
    // Compared as JSON because the clock and the random generator are functions.
    expect(JSON.stringify(createWorld())).toBe(JSON.stringify(createWorld()));
    expect(world.clock.now().toISOString()).toBe(new Date(SNAPSHOT_ISO).toISOString());
  });

  it('matches the branch table (04)', () => {
    const rows = getBranchTable(world).map((row) => [
      row.name,
      row.beds,
      row.occupied,
      Math.round(row.occupancyPct),
      row.icuFree,
      row.critical,
      row.erWaiting,
      formatLakhCrore(row.revenueTodayPaise),
      row.mainReason,
    ]);
    expect(rows).toEqual([
      ['Nizampet', 160, 135, 84, 1, 2, 6, '₹14.2 L', 'ICU fills by Wed 2 PM'],
      ['Kukatpally', 150, 123, 82, 2, 3, 9, '₹18.4 L', 'Night shift 3 nurses short'],
      ['Kondapur', 120, 95, 79, 4, 1, 4, '₹11.6 L', 'Can take 4 ICU transfers'],
      ['Sri Sri Prema', 110, 78, 71, null, 0, null, '₹4.9 L', 'Rehab beds 9 free'],
      ['Kadapa', 100, 88, 88, 1, 2, 7, '₹8.3 L', 'Cath lab backlog 35 min'],
      ['Proddutur', 80, 64, 80, 2, 1, 3, '₹5.1 L', 'Normal'],
    ]);
  });

  it('matches the dashboard tiles (04, 01)', () => {
    const kpis = dashboard();
    expect(tile(kpis, 'occupancy')).toBe('81% | 583 of 720 beds');
    expect(tile(kpis, 'critical')).toBe('9 | across 5 branches · 2 new');
    expect(tile(kpis, 'erWaiting')).toBe('29 | avg 16 min to triage');
    expect(tile(kpis, 'staffPresent')).toBe('94% | 1,243 of 1,326');
    expect(tile(kpis, 'revenueToday')).toBe('₹62.5 L | 91% of ₹68.7 L target');
    expect(tile(kpis, 'claimsAtRisk')).toBe('₹1.9 Cr | pending over 30 days');
  });

  it('matches the bed forecast and alerts (04)', () => {
    const forecast = getBedForecast(world);
    expect(forecast.points.map((point) => point.value)).toEqual([583, 605, 598, 590, 596, 600, 594]);
    expect(forecast.points.find((point) => point.isPeak)).toMatchObject({
      label: 'Wed',
      low: 593,
      high: 617,
    });
    expect(forecast.safeLimitLabel).toBe('Safe limit 648 (90%)');
    const alerts = getAlerts(world);
    expect(alerts.urgentCount).toBe(2);
    expect(alerts.items[0]?.title).toBe('Nizampet ICU 92% full');
  });

  it('matches the Kukatpally board (05)', () => {
    const { kpis, units } = getBedBoard(world, 'kukatpally');
    expect(tile(kpis, 'occupied')).toBe('123 / 150 | 82% · Kukatpally');
    expect(tile(kpis, 'free')).toBe('21 | 6 more being cleaned');
    expect(tile(kpis, 'dischargesToday')).toBe('16 | 11 very likely before 2 PM');
    expect(tile(kpis, 'icuDemand')).toBe('+3 | 1 free, 1 being cleaned');
    expect(tile(kpis, 'turnaround')).toBe('38 min | target 45 min');
    expect(units.slice(0, 4).map((unit) => [unit.name, unit.occupied, unit.capacity, unit.critical])).toEqual(
      [
        ['ICU-1 · Critical care', 10, 12, 2],
        ['Ward 2A · Medical', 21, 24, 0],
        ['Ward 3B · Surgical', 22, 24, 1],
        ['Private rooms', 13, 16, 0],
      ],
    );
    const discharges = getLikelyDischarges(world, 'kukatpally');
    expect(discharges.items.map((item) => [item.bedLabel, item.probabilityPct])).toEqual([
      ['2A-05', 92],
      ['IC-08', 88],
      ['3B-11', 81],
      ['PR-07', 77],
    ]);
    expect(discharges.mainBlocker).toBe(
      'Main blocker today: insurer approval (3 patients). Billing alerted.',
    );
  });

  it('accounts for every bed in every branch', () => {
    for (const { branchId, beds } of getBranchTable(world)) {
      const counts = countBeds(world.beds.filter((bed) => bed.branchId === branchId));
      expect(counts.occupied + counts.free + counts.cleaning + counts.reserved).toBe(beds);
    }
    expect(new Set(world.beds.map((bed) => bed.id)).size).toBe(720);
  });

  it('never shows another ICU full before Nizampet', () => {
    for (const branch of ['kukatpally', 'kondapur', 'kadapa', 'proddutur']) {
      for (const point of getIcuForecast(world, branch).points)
        expect(point.occupied).toBeLessThan(point.capacity);
    }
    expect(getIcuForecast(world, 'kukatpally').points.map((point) => point.occupied)).toEqual([
      10, 10, 10, 11, 11, 11, 11,
    ]);
    expect(getIcuForecast(world, 'sri-sri-prema').points).toEqual([]);
  });

  it('matches revenue and claims (06)', () => {
    const { kpis } = getRevenueSummary(world);
    expect(tile(kpis, 'billed')).toBe('₹4.96 Cr | 90% of pace · Nov ₹18.4 Cr');
    expect(tile(kpis, 'collectedToday')).toBe('₹48.6 L | cash, UPI, card, insurer');
    expect(tile(kpis, 'arpob')).toBe('₹10,520 | +3.1% vs November');
    expect(tile(kpis, 'claimsPending')).toBe('₹6.2 Cr | 412 open claims');
    expect(tile(kpis, 'rejectionRisk')).toBe('₹38 L | 11 claims flagged today');
    expect(tile(getPayerSummary(world).kpis, 'aarogyasri')).toBe(
      '₹2.65 Cr | 164 claims · ₹41 L over 60 days',
    );
    expect(tile(getPayerSummary(world).kpis, 'denialRate')).toBe(
      '7.4% → 4.9% | expected after AI checks, 90 days',
    );
    expect(tile(getRevenueSummary(world, 'today').kpis, 'billed')).toBe('₹62.5 L | 91% of pace');
    const week = getRevenueSummary(world, 'week').kpis[0];
    expect(sumBy(week?.trend ?? [], (value) => value)).toBe(week?.value);
  });

  it('projects the month end (06)', () => {
    const projection = getRevenueProjection(world);
    expect(formatLakhCrore(projection.projectedPaise)).toBe('₹19.6 Cr');
    expect(projection.note).toBe(
      'Likely ₹0.9 Cr short of target. Biggest lever: clear the 11 high-risk claims and the ₹2.3 L unbilled ICU items this week.',
    );
    expect(projection.points).toHaveLength(31);
    expect(projection.points[7]).toMatchObject({
      label: '8 Dec',
      actualPaise: rupees(4.96e7),
      forecastPaise: rupees(4.96e7),
    });
    expect(projection.points[30]).toMatchObject({
      label: '31 Dec',
      actualPaise: null,
      forecastPaise: projection.projectedPaise,
      lowPaise: projection.projectedPaise - projection.rangePaise,
      highPaise: projection.projectedPaise + projection.rangePaise,
    });
    // No range on days that are already billed, and none today either.
    expect(projection.points[0]).toMatchObject({ lowPaise: null, highPaise: null });
    expect(projection.points[7]).toMatchObject({ lowPaise: rupees(4.96e7), highPaise: rupees(4.96e7) });
  });

  it('names the branch of every claim by its id', () => {
    for (const claim of world.claims) {
      expect(world.branches.find((branch) => branch.id === claim.branchId)?.name).toBe(claim.branchName);
    }
  });

  it('keeps the two views of old claims equal', () => {
    expect(sumBy(world.branches, (branch) => branch.claimsOver30DaysPaise)).toBe(
      sumBy(PAYERS, (payer) => payer.over30DaysPaise),
    );
  });

  it('matches workforce (07)', () => {
    const { kpis } = getWorkforceSummary(world);
    expect(tile(kpis, 'totalStaff')).toBe('1,326 | rostered this shift');
    expect(tile(kpis, 'present')).toBe('1,243 | 93.7% · face scan + geo-fence');
    expect(tile(kpis, 'late')).toBe('38 | auto-flagged over 10 min');
    expect(tile(kpis, 'onLeave')).toBe('52 | 23 requests pending');
    expect(tile(kpis, 'gaps')).toBe('7 | 4 nurses, 2 GDA, 1 tech');
    expect(getStaffingForecast(world).branchName).toBe('Kukatpally');
  });

  it('matches approvals (08, 03)', () => {
    const { kpis, counts, owner, passPolicyCount, passPolicyAmountPaise } = getApprovalsSummary(world);
    expect(counts).toEqual({ all: 18, discount: 6, purchase: 9, refund: 3 });
    expect(passPolicyCount).toBe(13);
    expect(passPolicyAmountPaise).toBe(
      sumBy(
        listApprovals(world).items.filter((item) => item.passesPolicy),
        (item) => item.amountPaise ?? 0,
      ),
    );
    expect(owner).toEqual({ pending: 8, passPolicy: 3, passPolicyAmountPaise: rupees(214_500) });
    expect(tile(kpis, 'flagged')).toBe('3 | price or missing quote');
    expect(tile(kpis, 'decisionTime')).toBe('3 h 20 m | was 2.5 days on paper');
    expect(
      listApprovals(world, { needsOwner: true })
        .items.slice(0, 3)
        .map((item) => item.title),
    ).toEqual(['Syringe pumps ×4 · Kadapa ICU', 'Cardiac package · 15%', 'Laundry chemicals · quarterly']);
  });

  it('matches referrals (09)', () => {
    const { kpis } = getReferralSummary(world);
    expect(tile(kpis, 'referrals')).toBe('186 | last 8 days');
    expect(tile(kpis, 'admitted')).toBe('64 | 34% conversion');
    expect(tile(kpis, 'revenue')).toBe('₹1.42 Cr | 29% of billing');
    expect(tile(kpis, 'activeReferrers')).toBe('312 | sent 1+ in 90 days');
    expect(tile(kpis, 'drift')).toBe('21 | no referral expected next month');
    expect((WEEKLY_REFERRALS.at(-1) ?? 0) + REFERRALS_BEFORE_W8).toBe(186);
    expect(getTopReferrers(world).map((item) => item.name)).toEqual([
      'Dr. K. Srinivas',
      'Lakshmi Diagnostics',
      'Dr. P. Madhavi',
      'Sai Nursing Home',
      'Dr. A. Rahman',
      'Village health camp',
    ]);
    expect(getDriftRisk(world).map((item) => item.riskPct)).toEqual([86, 74, 61]);
  });

  it('matches the phone home tiles (01)', () => {
    expect(getHomeSummary(world).kpis.map((kpi) => [formatKpi(kpi, { compact: true }), kpi.caption])).toEqual(
      [
        ['583/720', '81% · peak ~605 Wed'],
        ['9', 'across 5 branches'],
        ['₹62.5 L', '91% of target'],
        ['8', '3 pass AI check'],
      ],
    );
  });

  it('keeps the phone tiles equal to the web dashboard after changes', () => {
    acceptBedPlan(world, 'plan-nizampet-transfer');
    acceptBedPlan(world, 'plan-kukatpally-er');
    bulkApprove(world, { scope: 'owner' });
    for (let count = 0; count < 20; count += 1) tick(world);

    const { kpis } = getHomeSummary(world);
    const value = (id: string) => kpis.find((kpi) => kpi.id === id)?.value;
    const rows = getBranchTable(world);
    expect(value('beds')).toBe(sumBy(rows, (row) => row.occupied ?? 0));
    expect(value('critical')).toBe(sumBy(rows, (row) => row.critical));
    expect(value('revenueToday')).toBe(sumBy(rows, (row) => row.revenueTodayPaise));
    expect(value('approvals')).toBe(getApprovalsSummary(world).owner.pending);
    expect(value('approvals')).toBe(5);
  });

  it('matches the briefing (01, 04)', () => {
    expect(getBriefing(world).items.map((item) => item.summary)).toEqual([
      'Approve ICU transfer to Kondapur',
      '11 claims (₹38 L) at rejection risk',
      '3 approvals pass policy, one tap',
    ]);
    const { generatedAt, headline } = getBriefing(world);
    expect(generatedAt).toBe('2026-12-08T07:00:00+05:30');
    expect(headline[1]?.text).toBe('Nizampet ICU will be full by Wednesday 2 PM');
    expect(getNotifications(world).items.map((item) => item.createdAt.slice(11, 16))).toEqual([
      '09:05',
      '08:52',
      '07:00',
    ]);
  });

  it('tells the story with the times in the designs', () => {
    expect(getAlerts(world).items[0]?.why).toContain('from ER by noon');
    expect(getAlerts(world).items[1]?.why).toContain('in OT till 10:30 AM');
    expect(getIcuForecast(world, 'kukatpally').note).toContain('tight from about 8 PM');
    expect(getIcuForecast(world, 'kadapa').note).toContain('fill on Thursday');
    expect(getLikelyDischarges(world, 'kukatpally').items[2]?.blocker).toBe('doctor round 11 AM');
    expect(getDriftRisk(world)[1]?.note).toBe('Complained about a bill delay on 2 Nov.');
    expect(world.visitPlan.eyebrow).toBe('AI visit plan · Ravi · Wednesday');
  });

  it('matches the scripted answers (02)', () => {
    const icu = askAi(world, { question: 'Which branch will run out of ICU beds first this week?' });
    const bars = icu.blocks.find((block) => block.type === 'barList');
    expect(bars?.items.map((item) => [item.label, item.valuePct])).toEqual([
      ['Nizampet', 100],
      ['Kadapa', 96],
      ['Kukatpally', 92],
      ['Proddutur', 75],
      ['Kondapur', 60],
    ]);
    const telugu = askAi(world, { question: 'ఈ నెల ఆదాయం టార్గెట్ చేరుతుందా?' });
    expect(telugu.language).toBe('te');
    expect(icu.confidencePct).toBe(91);
    // Its uncertainty is the range, as on the Revenue screen.
    expect(telugu.confidencePct).toBeUndefined();
    expect(JSON.stringify(telugu.blocks)).toContain('Likely between ₹18.8 Cr and ₹20.4 Cr.');
    expect(JSON.stringify(telugu.blocks)).toContain('about ₹0.9 Cr short of target.');
    expect(JSON.stringify(telugu.blocks)).toContain('Fixing 11 risky claims closes ₹38 L of it.');
    expect(answer('Who is absent today?')).toContain('83 of 1,326');
    expect(answer('What is the weather?')).toContain('I can answer questions about');
  });
});

describe('opened at another time', () => {
  it.each([
    '2026-12-16T16:20:00+05:30',
    '2026-12-31T23:50:00+05:30',
    '2027-01-01T00:10:00+05:30',
    '2027-04-30T06:30:00+05:30',
    '2028-02-28T13:59:00+05:30',
  ])('%s: the forecasts and the text follow the clock', (iso) => {
    const clock = fixedClock(iso);
    world = createWorld(clock);
    const now = clock.now();

    const forecast = getBedForecast(world);
    expect(forecast.points[0]?.date).toBe(toIstDate(now));
    const peakDay = formatWeekdayLong(world.branches[0]?.icu?.fullAt ?? now);
    expect(forecast.points.find((point) => point.isPeak)?.label).toBe(peakDay.slice(0, 3));
    expect(getBriefing(world).headline[1]?.text).toContain(peakDay);
    expect(Date.parse(getBriefing(world).generatedAt)).toBeLessThanOrEqual(now.getTime());

    const { day, daysInMonth } = istCalendar(now);
    const projection = getRevenueProjection(world);
    expect(projection.points).toHaveLength(daysInMonth);
    expect(projection.points[0]?.label).toMatch(/^1 /);
    expect(projection.points.filter((point) => point.actualPaise !== null)).toHaveLength(day);
    expect(projection.points.at(-1)?.forecastPaise).toBe(projection.projectedPaise);
    expect(projection.note).toContain('short of target');
    expect(tile(getReferralSummary(world).kpis, 'revenue')).toBe('₹1.42 Cr | 29% of billing');
  });

  it('shows the ICU full in the chart once the window reaches tomorrow 2 PM', () => {
    world = createWorld(fixedClock('2026-12-16T16:20:00+05:30'));
    const occupied = (): number[] => getIcuForecast(world, 'nizampet').points.map((point) => point.occupied);
    expect(occupied()).toEqual([11, 11, 11, 11, 11, 11, 12]);
    acceptBedPlan(world, 'plan-nizampet-transfer');
    expect(occupied()).toEqual([9, 9, 9, 9, 9, 9, 10]);
  });

  it('leaves no date from the designs behind', () => {
    // A Saturday in March: any Dec, Nov, Tue, Wed or Thu left in the text was typed in by hand.
    world = createWorld(fixedClock('2027-03-20T12:40:00+05:30'));
    const branches = world.branches.map((branch) => branch.id);
    const everything = JSON.stringify([
      getBriefing(world),
      getNotifications(world),
      getAlerts(world),
      getBranchTable(world),
      getRevenueSummary(world),
      getRevenueProjection(world),
      getDriftRisk(world),
      world.visitPlan,
      world.bedPlans,
      listApprovals(world, { limit: 70 }).items.map((item) => [item.subtitle, item.recommendation.reason]),
      branches.map((id) => [getBedBoard(world, id).kpis, getIcuForecast(world, id)]),
      ['Which ICU fills first?', 'Will revenue reach the target?', 'How many referrals?'].map(answer),
    ]);
    expect(everything).not.toMatch(
      /\b(Dec|Nov|December|November|Tue|Wed|Thu|Tuesday|Wednesday|Thursday)\b|2026/,
    );
    expect(everything).toContain('Nizampet ICU will be full by Sunday 2 PM');
    expect(everything).toContain('vs February');
  });
});

describe('branch filters', () => {
  const ids = ['nizampet', 'kukatpally', 'kondapur', 'sri-sri-prema', 'kadapa', 'proddutur'];
  const valueOf = (kpis: Kpi[], id: string): number => kpis.find((kpi) => kpi.id === id)?.value ?? NaN;

  it.each([
    [
      'dashboard',
      (branch?: string) => dashboard(branch),
      ['critical', 'erWaiting', 'revenueToday', 'claimsAtRisk'],
    ],
    [
      'workforce',
      (branch?: string) => getWorkforceSummary(world, branch).kpis,
      ['totalStaff', 'present', 'late', 'onLeave', 'gaps'],
    ],
    [
      'referrals',
      (branch?: string) => getReferralSummary(world, branch).kpis,
      ['referrals', 'admitted', 'revenue', 'activeReferrers', 'drift'],
    ],
  ] as const)('%s: the six branches add up to the group', (_, load, kpiIds) => {
    for (const id of kpiIds)
      expect(sumBy(ids, (branch) => valueOf(load(branch), id))).toBe(valueOf(load(), id));
  });

  it('never has more people present than rostered', () => {
    for (const id of ids) {
      for (const row of getAttendanceByCategory(world, id).items) {
        expect(row.present).toBeGreaterThan(0);
        expect(row.present).toBeLessThanOrEqual(row.rostered);
      }
    }
  });

  it('names referrers in every branch, and never more than the branch total', () => {
    for (const id of ids) {
      const { kpis } = getReferralSummary(world, id);
      const top = getTopReferrers(world, id);
      expect(top.length).toBeGreaterThan(0);
      expect(sumBy(top, (item) => item.referrals)).toBeLessThanOrEqual(valueOf(kpis, 'referrals'));
      expect(sumBy(top, (item) => item.admitted)).toBeLessThanOrEqual(valueOf(kpis, 'admitted'));
      expect(sumBy(top, (item) => item.revenuePaise)).toBeLessThanOrEqual(valueOf(kpis, 'revenue'));
      const drifting = getDriftRisk(world, id);
      expect(drifting.length).toBeGreaterThan(0);
      expect(drifting.length).toBeLessThanOrEqual(valueOf(kpis, 'drift'));
    }
  });

  it('shows the visit plan only for the branches on the route', () => {
    expect(getVisitPlan(world).plan?.stops).toHaveLength(4);
    expect(ids.filter((id) => getVisitPlan(world, id).plan)).toEqual(['nizampet', 'kukatpally']);
  });

  it('splits weekly referrals without losing any', () => {
    WEEKLY_REFERRALS.forEach((count, week) => {
      expect(sumBy(ids, (id) => getWeeklyReferrals(world, id)[week]?.count ?? 0)).toBe(count);
    });
  });
});

describe('accepting the Kukatpally bed plan', () => {
  it('moves the patients and updates every screen', () => {
    expect(acceptBedPlan(world, 'plan-kukatpally-er').status).toBe('accepted');
    const { kpis, units } = getBedBoard(world, 'kukatpally');
    expect(tile(kpis, 'occupied')).toBe('124 / 150 | 83% · Kukatpally');
    expect(tile(kpis, 'free')).toBe('18 | 7 more being cleaned');
    expect(units[0]).toMatchObject({ occupied: 10, capacity: 12 });
    expect(world.beds.find((bed) => bed.id === 'kukatpally:2A-09')?.status).toBe('reserved');
    expect(tile(dashboard(), 'occupancy')).toBe('81% | 584 of 720 beds');
    expect(tile(dashboard(), 'erWaiting')).toBe('28 | avg 16 min to triage');
  });

  it('does nothing the second time', () => {
    acceptBedPlan(world, 'plan-kukatpally-er');
    const after = structuredClone(world.beds);
    acceptBedPlan(world, 'plan-kukatpally-er');
    expect(world.beds).toEqual(after);
    expect(tile(dashboard(), 'erWaiting')).toBe('28 | avg 16 min to triage');
  });
});

describe('accepting the Nizampet transfer', () => {
  beforeEach(() => acceptBedPlan(world, 'plan-nizampet-transfer'));

  it('eases Nizampet, fills Kondapur and keeps the group total', () => {
    const rows = getBranchTable(world);
    expect(rows.find((row) => row.branchId === 'nizampet')).toMatchObject({
      icuFree: 3,
      occupied: 133,
      risk: 'medium',
    });
    expect(rows.find((row) => row.branchId === 'kondapur')).toMatchObject({
      icuFree: 2,
      occupied: 97,
      mainReason: 'Can take 2 ICU transfers',
    });
    expect(tile(dashboard(), 'occupancy')).toBe('81% | 583 of 720 beds');
  });

  it('updates the alert, briefing, notifications and Ask AI', () => {
    expect(getAlerts(world)).toMatchObject({
      urgentCount: 1,
      items: [{ title: 'Nizampet ICU 75% full' }, {}, {}],
    });
    expect(getBriefing(world).items[0]?.summary).toBe('ICU transfer to Kondapur accepted');
    expect(getNotifications(world).unreadCount).toBe(1);
    expect(answer('Which branch fills its ICU first?')).toContain('No ICU fills up by Wed 2 PM now.');
  });
});

describe('approvals', () => {
  it('approving the owner queue clears only what passes policy in the owner queue', () => {
    expect(bulkApprove(world, { scope: 'owner' })).toEqual({
      approvedCount: 3,
      amountPaise: rupees(214_500),
    });
    expect(getApprovalsSummary(world)).toMatchObject({
      counts: { all: 15 },
      passPolicyCount: 10,
      owner: { pending: 5, passPolicy: 0, passPolicyAmountPaise: 0 },
    });
    expect(getBriefing(world).items[2]?.summary).toBe('5 approvals need your decision');
  });

  it('"Approve all that pass" leaves every flagged and unclear request', () => {
    expect(bulkApprove(world, { scope: 'all' }).approvedCount).toBe(13);
    const left = listApprovals(world).items;
    expect(left).toHaveLength(5);
    expect(left.some((item) => item.passesPolicy)).toBe(false);
  });

  it('pages through everything once, even if an item is decided on the way', () => {
    const first = listApprovals(world, { limit: 7 });
    decideApproval(world, first.nextCursor ?? '', { decision: 'approve' });
    const second = listApprovals(world, { limit: 7, cursor: first.nextCursor ?? '' });
    const third = listApprovals(world, { limit: 7, cursor: second.nextCursor ?? '' });
    expect(new Set([...first.items, ...second.items, ...third.items].map((item) => item.id)).size).toBe(18);
    expect(third.nextCursor).toBeNull();
  });
});

describe('claims and alerts', () => {
  it('fixing a claim lowers the risk total, then it can be submitted', () => {
    const fixed = applyClaimAction(world, 'CL-88412', { fixKey: 'attach-summary' });
    expect(fixed).toMatchObject({ status: 'fixed', riskPct: 10, fix: { key: 'submit' } });
    expect(tile(getRevenueSummary(world).kpis, 'rejectionRisk')).toBe('₹36.6 L | 10 claims flagged today');
    expect(getRevenueProjection(world).note).toContain('the 10 high-risk claims');
    expect(getBriefing(world).items[1]?.summary).toBe('10 claims (₹36.6 L) at rejection risk');
    expect(applyClaimAction(world, 'CL-88412', { fixKey: 'submit' }).status).toBe('submitted');
  });

  it('an alert that was acted on is no longer urgent', () => {
    expect(runAlertAction(world, 'alert-kadapa-cath', { actionId: 'call-doctor' }).status).toBe('done');
    expect(getAlerts(world).urgentCount).toBe(1);
  });
});

describe('live ticks', () => {
  it('stay believable over a whole demo', () => {
    for (let i = 0; i < 500; i++) tick(world);
    for (const branch of world.branches) {
      expect(branch.revenueTodayPaise).toBeLessThanOrEqual(branch.revenueTargetPaise);
      expect(Number.isInteger(branch.revenueTodayPaise)).toBe(true);
      if (branch.erWaiting !== null) expect(branch.erWaiting).toBeGreaterThan(0);
    }
    const tableTotal = sumBy(getBranchTable(world), (row) => row.revenueTodayPaise);
    expect(dashboard().find((kpi) => kpi.id === 'revenueToday')?.value).toBe(tableTotal);
    expect(formatLakhCrore(getRevenueProjection(world).projectedPaise)).toMatch(/^₹19\.6\d? Cr$/);
  });

  it('stop when asked', () => {
    vi.useFakeTimers();
    const onTick = vi.fn();
    const stop = startTicks(world, onTick, 1000);
    vi.advanceTimersByTime(3000);
    stop();
    vi.advanceTimersByTime(3000);
    expect(onTick).toHaveBeenCalledTimes(3);
    vi.useRealTimers();
  });
});

describe('seeded helpers', () => {
  it('split totals exactly', () => {
    expect(splitByWeight(10, [1, 1, 1])).toEqual([4, 3, 3]);
    expect(createRandom(1)()).toBe(createRandom(1)());
  });
});
