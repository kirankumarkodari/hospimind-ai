/** Approvals on web (08) and mobile (03). */
import type {
  Approval,
  ApprovalPage,
  ApprovalsSummary,
  ApprovalType,
  Insight,
  ListApprovalsParams,
} from '@hospimind/contracts';
import { COMING_SOON } from '@hospimind/domain';
import { MockApiError } from '../errors';
import { sumBy } from '../money';
import { DECISION_TIME_MINUTES, type ApprovalState } from '../seed/approvals';
import type { World } from '../world';

export function toApproval(world: World, item: ApprovalState): Approval {
  return {
    id: item.id,
    type: item.type,
    title: item.title,
    subtitle: item.subtitle,
    branchId: item.branchId,
    branchName: world.branches.find((branch) => branch.id === item.branchId)?.name ?? 'All',
    amountPaise: item.amountPaise,
    recommendation: { verdict: item.verdict, scorePct: item.scorePct, reason: item.reason },
    passesPolicy: item.passesPolicy,
    needsOwner: item.needsOwner,
    status: item.status,
    decidedAt: item.decidedAt,
  };
}

const MAX_PAGE = 200;

export function listApprovals(world: World, params: ListApprovalsParams = {}): ApprovalPage {
  const { type = 'all', status = 'pending', needsOwner, cursor, limit = 50 } = params;
  const matching = world.approvals.filter(
    (item) =>
      (type === 'all' || item.type === type) &&
      (status === 'all' || item.status === status) &&
      (needsOwner === undefined || item.needsOwner === needsOwner),
  );
  // The cursor is the last id already sent. It is looked up in the full list, so it
  // still works after that item has been decided and left the filtered list.
  const lastSent = cursor ? world.approvals.findIndex((item) => item.id === cursor) : -1;
  if (cursor && lastSent < 0) throw new MockApiError(400, 'Unknown cursor');
  const rest = matching.filter((item) => world.approvals.indexOf(item) > lastSent);
  const page = rest.slice(0, Math.min(Math.max(limit, 1), MAX_PAGE));
  return {
    items: page.map((item) => toApproval(world, item)),
    total: matching.length,
    nextCursor: page.length < rest.length ? (page.at(-1)?.id ?? null) : null,
  };
}

export function getApprovalsSummary(world: World): ApprovalsSummary {
  const pending = world.approvals.filter((item) => item.status === 'pending');
  const countOf = (type: ApprovalType): number => pending.filter((item) => item.type === type).length;
  const passing = pending.filter((item) => item.passesPolicy);
  const owner = pending.filter((item) => item.needsOwner);
  const ownerPassing = owner.filter((item) => item.passesPolicy);
  const flagged = pending.filter((item) => item.flagged).length;
  return {
    counts: {
      all: pending.length,
      discount: countOf('discount'),
      purchase: countOf('purchase'),
      refund: countOf('refund'),
      overtime: countOf('overtime'),
    },
    passPolicyCount: passing.length,
    passPolicyAmountPaise: sumBy(passing, (item) => item.amountPaise ?? 0),
    owner: {
      pending: owner.length,
      passPolicy: ownerPassing.length,
      passPolicyAmountPaise: sumBy(ownerPassing, (item) => item.amountPaise ?? 0),
    },
    kpis: [
      {
        id: 'waiting',
        label: 'Waiting',
        value: pending.length,
        unit: 'count',
        caption: `${owner.length} ${owner.length === 1 ? 'needs' : 'need'} the owner`,
        tone: 'default',
        ai: false,
      },
      {
        id: 'passPolicy',
        label: 'Pass policy',
        value: passing.length,
        unit: 'count',
        caption: 'can be approved in one tap',
        tone: 'default',
        ai: true,
      },
      {
        id: 'flagged',
        label: 'Flagged',
        value: flagged,
        unit: 'count',
        caption: 'price, pattern or missing quote',
        tone: flagged > 0 ? 'warning' : 'good',
        ai: true,
      },
      {
        id: 'decisionTime',
        label: 'Avg decision time',
        value: DECISION_TIME_MINUTES.at(-1) ?? 0,
        unit: 'minutes',
        caption: 'was 2.5 days on paper',
        trend: DECISION_TIME_MINUTES,
        tone: 'default',
        ai: false,
      },
    ],
  };
}

export function getApprovalPatterns(world: World): Insight[] {
  const id = 'pattern-laundry';
  return [
    {
      id,
      eyebrow: 'Pattern spotted',
      title: 'Laundry chemicals: 3 orders in 6 months, each from the same single vendor, prices up 18%.',
      detail: 'Suggest: ask for 3 quotes and a rate contract. Likely saving ₹1.1 L a year.',
      confidencePct: 89,
      status: world.handled.has(id) ? 'done' : 'open',
      actions: [
        {
          id: 'ask-quotes',
          label: 'Ask for quotes',
          kind: 'command',
          target: 'approvals.patterns.run',
          style: 'primary',
        },
        { id: 'see-orders', label: 'See orders', kind: 'command', target: COMING_SOON, style: 'secondary' },
      ],
    },
  ];
}
