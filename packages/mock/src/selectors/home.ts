/** Morning briefing (01, 04), the phone's Home tiles (01) and notifications. */
import {
  addHours,
  formatCount,
  formatLakhCrore,
  formatPercent,
  formatWeekdayLong,
  istCalendar,
  percentOf,
  toIstIso,
} from '@hospimind/domain';
import type { Briefing, BriefingItem, Kpi, KpiSet, NotificationList } from '@hospimind/contracts';
import { sumBy } from '../money';
import { briefingTime, icuFullAt, icuFullLabel, inHours } from '../story';
import { countBeds, countIcu, type World } from '../world';
import { getApprovalsSummary } from './approvals';
import { getBedForecast, getDashboardSummary, isTransferAccepted } from './operations';
import { flaggedClaims } from './revenue';

/** The headline is the text sent at 7:00 AM. The three items follow the live numbers. */
export function getBriefing(world: World): Briefing {
  return {
    generatedAt: toIstIso(briefingTime(world.openedAt)),
    greeting: `${greeting(world.clock.now())}, ${world.me.greetingName ?? world.me.name}`,
    headline: [
      { text: `Good morning, ${world.me.greetingName ?? world.me.name}. The group is steady at 81%, but ` },
      {
        text: `Nizampet ICU will be full by ${formatWeekdayLong(icuFullAt(world.openedAt))} 2 PM`,
        emphasis: 'highlight',
      },
      { text: '. Three things need you today.' },
    ],
    headlineShort: [
      { text: 'Group steady at 81%. ' },
      { text: `Nizampet ICU full by ${icuFullLabel(world.openedAt)}.`, emphasis: 'highlight' },
      { text: ' 3 things need you.' },
    ],
    items: [bedsItem(world), moneyItem(world), approvalsItem(world)],
    audio: { language: 'te', languageLabel: 'Telugu', durationSeconds: 48, url: '/audio/briefing-te.mp3' },
    sentOnWhatsApp: true,
  };
}

function greeting(now: Date): string {
  const { hour } = istCalendar(now);
  if (hour < 12) return 'Good morning';
  return hour < 17 ? 'Good afternoon' : 'Good evening';
}

function bedsItem(world: World): BriefingItem {
  const common = { id: 'brief-beds', category: 'beds', title: 'Beds' } as const;
  if (isTransferAccepted(world)) {
    return {
      ...common,
      detail: 'Transfer accepted. 2 stable ICU patients are moving from Nizampet to Kondapur.',
      summary: 'ICU transfer to Kondapur accepted',
      action: {
        id: 'see-beds',
        label: 'See beds',
        kind: 'navigate',
        target: '/beds?branch=nizampet',
        style: 'link',
      },
    };
  }
  const kondapur = countIcu(world, 'kondapur');
  return {
    ...common,
    detail: `Move 2 stable ICU patients from Nizampet to Kondapur (${kondapur ? kondapur.total - kondapur.occupied : 0} free).`,
    summary: 'Approve ICU transfer to Kondapur',
    action: {
      id: 'review-transfer',
      label: 'Review transfer',
      kind: 'navigate',
      target: '/beds?branch=nizampet',
      style: 'link',
    },
  };
}

function moneyItem(world: World): BriefingItem {
  const flagged = flaggedClaims(world);
  const amount = formatLakhCrore(sumBy(flagged, (claim) => claim.amountPaise));
  const claims = flagged.length === 1 ? 'claim' : 'claims';
  return {
    id: 'brief-money',
    category: 'money',
    title: 'Money',
    detail:
      flagged.length > 0
        ? `${flagged.length} ${claims} (${amount}) likely to be rejected, mostly missing documents.`
        : 'All flagged claims are fixed.',
    summary:
      flagged.length > 0
        ? `${flagged.length} ${claims} (${amount}) at rejection risk`
        : 'All flagged claims are fixed',
    action: {
      id: 'fix-claims',
      label: flagged.length > 0 ? 'Fix before submit' : 'See claims',
      kind: 'navigate',
      target: '/revenue#claims',
      style: 'link',
    },
  };
}

const needs = (count: number): string => (count === 1 ? '1 approval needs' : `${count} approvals need`);

function approvalsItem(world: World): BriefingItem {
  const { pending, passPolicy } = getApprovalsSummary(world).owner;
  const oneTap = passPolicy === 1 ? '1 passes policy' : `${passPolicy} pass policy`;
  return {
    id: 'brief-approvals',
    category: 'approvals',
    title: 'Approvals',
    detail:
      passPolicy > 0
        ? `${pending} waiting. ${oneTap} and can be approved in one tap.`
        : pending > 0
          ? `${pending} waiting, each needs your decision.`
          : 'Nothing is waiting for you.',
    summary:
      passPolicy > 0
        ? `${passPolicy} ${passPolicy === 1 ? 'approval passes' : 'approvals pass'} policy, one tap`
        : pending > 0
          ? `${needs(pending)} your decision`
          : 'No approvals waiting',
    action: {
      id: 'open-approvals',
      label: 'Open approvals',
      kind: 'navigate',
      target: '/approvals',
      style: 'link',
    },
  };
}

/** The phone's four tiles. They restate the Command dashboard's numbers, so the two always agree. */
export function getHomeSummary(world: World): KpiSet {
  const { asOf, scopeLabel, kpis } = getDashboardSummary(world);
  const trendOf = (id: string): number[] | undefined => kpis.find((kpi) => kpi.id === id)?.trend;
  const beds = countBeds(world.beds);
  const peak = getBedForecast(world).points.find((point) => point.isPeak);
  const criticalBranches = new Set(
    world.beds.filter((bed) => bed.status === 'critical').map((bed) => bed.branchId),
  ).size;
  const revenue = sumBy(world.branches, (branch) => branch.revenueTodayPaise);
  const target = sumBy(world.branches, (branch) => branch.revenueTargetPaise);
  const { pending, passPolicy } = getApprovalsSummary(world).owner;

  const tiles: Kpi[] = [
    {
      id: 'beds',
      label: 'Beds',
      value: beds.occupied,
      total: beds.total,
      unit: 'count',
      caption: [
        formatPercent(percentOf(beds.occupied, beds.total)),
        peak && `peak ~${formatCount(peak.value)} ${peak.label}`,
      ]
        .filter(Boolean)
        .join(' · '),
      trend: trendOf('occupancy'),
      tone: 'default',
      ai: false,
    },
    {
      id: 'critical',
      label: 'Critical',
      value: beds.critical,
      unit: 'count',
      caption: `across ${criticalBranches} ${criticalBranches === 1 ? 'branch' : 'branches'}`,
      trend: trendOf('critical'),
      tone: 'warning',
      ai: false,
    },
    {
      id: 'revenueToday',
      label: 'Revenue today',
      value: revenue,
      unit: 'paise',
      caption: `${formatPercent(percentOf(revenue, target))} of target`,
      trend: trendOf('revenueToday'),
      tone: 'default',
      ai: false,
    },
    {
      id: 'approvals',
      label: 'Approvals',
      value: pending,
      unit: 'count',
      caption: `${passPolicy} ${passPolicy === 1 ? 'passes' : 'pass'} AI check`,
      tone: 'default',
      ai: false,
    },
  ];
  return { asOf, scopeLabel, kpis: tiles };
}

export function getNotifications(world: World): NotificationList {
  const { pending } = getApprovalsSummary(world).owner;
  const minutesAgo = (minutes: number): string => toIstIso(addHours(world.openedAt, -minutes / 60));
  const items: NotificationList['items'] = [
    {
      id: 'note-nizampet-icu',
      title: 'Nizampet ICU 92% full',
      body: `2 ER admissions expected by ${inHours(world.openedAt, 2.5)}. Kondapur has ICU beds free.`,
      createdAt: minutesAgo(7),
      read: isTransferAccepted(world),
      link: '/beds?branch=nizampet',
      severity: 'urgent',
    },
    {
      id: 'note-kadapa-cath',
      title: 'Kadapa cath lab running 35 min late',
      body: `2 procedures waiting. On-call doctor in OT till ${inHours(world.openedAt, 1)}.`,
      createdAt: minutesAgo(20),
      read: world.handled.has('alert-kadapa-cath'),
      link: '/command',
      severity: 'urgent',
    },
    {
      id: 'note-approvals',
      title: pending > 0 ? `${needs(pending)} you` : 'No approvals waiting',
      body: 'Each one is already checked against your rules.',
      createdAt: toIstIso(briefingTime(world.openedAt)),
      read: true,
      link: '/approvals',
      severity: 'info',
    },
  ];
  return { unreadCount: items.filter((item) => !item.read).length, items };
}
