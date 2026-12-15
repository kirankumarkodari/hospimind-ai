/** Morning briefing (01, 04) and notifications. */
import { formatLakhCrore } from '@hospimind/domain';
import type { Briefing, BriefingItem, NotificationList } from '@hospimind/contracts';
import { sumBy } from '../money';
import { countIcu, type World } from '../world';
import { getApprovalsSummary } from './approvals';
import { isTransferAccepted } from './operations';
import { flaggedClaims } from './revenue';

/** The headline is the text sent at 7:00 AM. The three items follow the live numbers. */
export function getBriefing(world: World): Briefing {
  return {
    generatedAt: '2026-12-08T07:00:00+05:30',
    greeting: `Good morning, ${world.me.greetingName ?? world.me.name}`,
    headline: [
      { text: `Good morning, ${world.me.greetingName ?? world.me.name}. The group is steady at 81%, but ` },
      { text: 'Nizampet ICU will be full by Wednesday 2 PM', emphasis: 'highlight' },
      { text: '. Three things need you today.' },
    ],
    headlineShort: [
      { text: 'Group steady at 81%. ' },
      { text: 'Nizampet ICU full by Wed 2 PM.', emphasis: 'highlight' },
      { text: ' 3 things need you.' },
    ],
    items: [bedsItem(world), moneyItem(world), approvalsItem(world)],
    audio: { language: 'te', languageLabel: 'Telugu', durationSeconds: 48, url: '/audio/briefing-te.mp3' },
    sentOnWhatsApp: true,
  };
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
      target: '/revenue',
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

export function getNotifications(world: World): NotificationList {
  const { pending } = getApprovalsSummary(world).owner;
  const items: NotificationList['items'] = [
    {
      id: 'note-nizampet-icu',
      title: 'Nizampet ICU 92% full',
      body: '2 ER admissions expected by noon. Kondapur has ICU beds free.',
      createdAt: '2026-12-08T09:05:00+05:30',
      read: isTransferAccepted(world),
      link: '/beds?branch=nizampet',
      severity: 'urgent',
    },
    {
      id: 'note-kadapa-cath',
      title: 'Kadapa cath lab running 35 min late',
      body: '2 procedures waiting. On-call doctor in OT till 10:30.',
      createdAt: '2026-12-08T08:52:00+05:30',
      read: world.handled.has('alert-kadapa-cath'),
      link: '/command',
      severity: 'urgent',
    },
    {
      id: 'note-approvals',
      title: pending > 0 ? `${needs(pending)} you` : 'No approvals waiting',
      body: 'Each one is already checked against your rules.',
      createdAt: '2026-12-08T07:00:00+05:30',
      read: true,
      link: '/approvals',
      severity: 'info',
    },
  ];
  return { unreadCount: items.filter((item) => !item.read).length, items };
}
