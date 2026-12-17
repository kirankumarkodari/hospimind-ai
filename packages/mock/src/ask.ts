/**
 * Scripted Ask AI. Questions are matched by keyword and answered from the live world.
 * The real AI service will return the same blocks.
 */
import {
  addDays,
  formatCount,
  formatCrore,
  formatDuration,
  formatLakhCrore,
  formatMonthLong,
  formatPercent,
  formatWeekdayLong,
  istCalendar,
  percentOf,
} from '@hospimind/domain';
import type {
  AnswerBlock,
  AskRequest,
  AskResponse,
  BarListBlockItemsItem,
  RichSegment,
} from '@hospimind/contracts';
import { MockApiError } from './errors';
import { sumBy } from './money';
import { REVENUE } from './seed/revenue';
import { ON_LEAVE } from './seed/workforce';
import { getApprovalsSummary } from './selectors/approvals';
import { getBranchTable, isTransferAccepted } from './selectors/operations';
import { getReferralSummary, getTopReferrers } from './selectors/referrals';
import { flaggedClaims, projectedMonth } from './selectors/revenue';
import { attendanceFor } from './selectors/workforce';
import { icuFullLabel } from './story';
import { countIcu, type World } from './world';

/** Suggested questions, in the order the chat offers them. */
export const SUGGESTED_QUESTIONS = [
  'Which branch will run out of ICU beds first this week?',
  'ఈ నెల ఆదాయం టార్గెట్ చేరుతుందా?',
  'Who is absent today?',
  'Top 5 unpaid claims',
];

export const FALLBACK_TEXT =
  'I can answer questions about beds, staff, money, claims, approvals and referrals.';

const text = (...segments: (string | RichSegment)[]): AnswerBlock => ({
  type: 'text',
  segments: segments.map((segment) => (typeof segment === 'string' ? { text: segment } : segment)),
});
const strong = (value: string): RichSegment => ({ text: value, emphasis: 'strong' });
const note = (value: string): AnswerBlock => ({ type: 'note', text: value });
const open = (label: string, target: string, primary = true): AnswerBlock => ({
  type: 'actions',
  actions: [
    { id: `open-${target}`, label, kind: 'navigate', target, style: primary ? 'primary' : 'secondary' },
  ],
});

interface Topic {
  pattern: RegExp;
  answer: (world: World) => AnswerBlock[];
  /** For predictions only. The other answers are counted from live data. */
  confidencePct?: number;
}

/** Checked in order, so the narrower topics come first. */
const TOPICS: Topic[] = [
  // The same score as the Nizampet ICU alert and transfer plan.
  { pattern: /\bicu\b|ఐసీయూ/, answer: icuAnswer, confidencePct: 91 },
  { pattern: /\bclaims?\b|unpaid|క్లెయిమ్/, answer: claimsAnswer },
  { pattern: /referr|doctors? who send/, answer: referralsAnswer },
  { pattern: /approv|pending request/, answer: approvalsAnswer },
  { pattern: /absent|attendance|staff|on leave|present today|nurses/, answer: staffAnswer },
  { pattern: /revenue|target|money|billing|income|ఆదాయం|టార్గెట్/, answer: revenueAnswer },
  { pattern: /\bbeds?\b|occupan|which branch is full/, answer: bedsAnswer },
];

export function askAi(world: World, { question }: AskRequest): AskResponse {
  const asked = question.trim();
  if (!asked) throw new MockApiError(400, 'Please type a question');
  const topic = TOPICS.find(({ pattern }) => pattern.test(asked.toLowerCase()));
  return {
    id: `answer-${hash(asked)}`,
    question: asked,
    language: /[ఀ-౿]/.test(asked) ? 'te' : 'en',
    blocks: topic ? topic.answer(world) : [text(FALLBACK_TEXT)],
    confidencePct: topic?.confidencePct,
    followUps: SUGGESTED_QUESTIONS.filter((item) => item !== asked),
    source: 'scripted',
  };
}

function icuAnswer(world: World): AnswerBlock[] {
  const outlook = world.branches
    .flatMap((branch) => {
      const icu = countIcu(world, branch.id);
      if (!icu || !branch.icu) return [];
      const change = icu.occupied - (branch.icu.next24h[0] ?? icu.occupied);
      const pct = Math.min(100, Math.round(percentOf(branch.icu.tomorrow2pm + change, icu.total)));
      return [{ id: branch.id, name: branch.name, pct }];
    })
    .sort((a, b) => b.pct - a.pct);
  const [first, second] = outlook;
  if (!first || !second) return [text(FALLBACK_TEXT)];

  const bars: BarListBlockItemsItem[] = outlook.map(({ name, pct }) => ({
    label: name,
    valuePct: pct,
    tone: pct >= 95 ? 'warning' : 'good',
  }));
  const fullBy = icuFullLabel(world.openedAt);
  const nextToFill = formatWeekdayLong(addDays(world.openedAt, 2));
  const barList: AnswerBlock = {
    type: 'barList',
    title: `ICU occupancy · forecast ${fullBy}`,
    items: bars,
  };
  const kondapur = countIcu(world, 'kondapur');
  const spare = kondapur ? kondapur.total - kondapur.occupied : 0;

  if (isTransferAccepted(world)) {
    return [
      text(
        `No ICU fills up by ${fullBy} now. `,
        strong(first.name),
        ` is the tightest and is likely to fill on ${nextToFill}.`,
      ),
      barList,
      note(`Why: the Nizampet transfer is accepted. Kondapur still has ${spare} ICU beds free.`),
      open(`See ${first.name} ICU`, `/beds?branch=${first.id}&unit=icu`),
    ];
  }
  return [
    text(strong(first.name), ', around ', strong(fullBy), `. ${second.name} follows on ${nextToFill}.`),
    barList,
    note(
      `Why: 2 ER admissions expected, only 1 likely discharge. Kondapur will still have ${spare} ICU beds free.`,
    ),
    {
      type: 'actions',
      actions: [
        {
          id: 'plan-transfer',
          label: 'Plan transfer to Kondapur',
          kind: 'navigate',
          target: '/beds?branch=nizampet',
          style: 'primary',
        },
        {
          id: 'show-patients',
          label: 'Show patients',
          kind: 'navigate',
          target: '/beds?branch=nizampet&unit=icu',
          style: 'secondary',
        },
      ],
    },
  ];
}

function revenueAnswer(world: World): AnswerBlock[] {
  const { projected, gap } = projectedMonth(world);
  const { day, daysInMonth } = istCalendar(world.clock.now());
  const daysLeft = daysInMonth - day;
  const range = REVENUE.forecastRangePaise;
  const flagged = flaggedClaims(world);
  const amount = formatLakhCrore(sumBy(flagged, (claim) => claim.amountPaise));
  return [
    text(
      `${formatMonthLong(world.clock.now())} likely ends at `,
      strong(formatLakhCrore(projected)),
      `, about ${formatCrore(gap)} short of target.`,
      flagged.length > 0
        ? ` Fixing ${flagged.length} risky ${flagged.length === 1 ? 'claim' : 'claims'} closes ${amount} of it.`
        : '',
    ),
    note(
      daysLeft > 0
        ? `Why: billing so far plus the usual amount for the ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left. Likely between ${formatCrore(projected - range)} and ${formatCrore(projected + range)}.`
        : 'Why: this is the billing up to today, the last day of the month.',
    ),
    open('Open revenue', '/revenue'),
  ];
}

function staffAnswer(world: World): AnswerBlock[] {
  const rows = attendanceFor(world, world.branches);
  const present = sumBy(rows, (row) => row.present);
  const rostered = sumBy(rows, (row) => row.rostered);
  const byGap = rows
    .map((row) => ({ label: row.category, valuePct: Math.round(percentOf(row.present, row.rostered)) }))
    .sort((a, b) => a.valuePct - b.valuePct);
  return [
    text(
      strong(`${formatCount(rostered - present)} of ${formatCount(rostered)}`),
      ` rostered staff are not in today. ${formatPercent(percentOf(present, rostered))} are present.`,
    ),
    {
      type: 'barList',
      title: 'Present by category · lowest first',
      items: byGap.slice(0, 5).map((row) => ({ ...row, tone: row.valuePct < 90 ? 'warning' : 'good' })),
    },
    note(`${ON_LEAVE} people are on approved leave.`),
    open('Open workforce', '/workforce'),
  ];
}

function claimsAnswer(world: World): AnswerBlock[] {
  const top = world.claims
    .filter((claim) => claim.status !== 'submitted')
    .sort((a, b) => b.amountPaise - a.amountPaise)
    .slice(0, 5);
  if (top.length === 0) return [text('Every claim on your list has been submitted.')];
  return [
    text(
      `The top ${top.length} unpaid claims add up to `,
      strong(formatLakhCrore(sumBy(top, (claim) => claim.amountPaise))),
      '. The bars show the chance of rejection.',
    ),
    {
      type: 'barList',
      title: 'Rejection risk · largest claims first',
      items: top.map((claim) => ({
        label: `${claim.caseLabel}, ${claim.branchName} · ${formatLakhCrore(claim.amountPaise)}`,
        valuePct: claim.riskPct,
        tone: claim.riskPct >= 70 ? 'warning' : claim.riskPct >= 40 ? 'caution' : 'good',
      })),
    },
    open('Open claims', '/revenue#claims'),
  ];
}

function approvalsAnswer(world: World): AnswerBlock[] {
  const { owner, kpis } = getApprovalsSummary(world);
  const decisionTime = kpis.find((kpi) => kpi.id === 'decisionTime')?.value ?? 0;
  return [
    text(
      strong(owner.pending === 1 ? '1 approval' : `${owner.pending} approvals`),
      ` waiting for you. ${owner.passPolicy} within policy (${formatLakhCrore(owner.passPolicyAmountPaise)}).`,
    ),
    note(`Average decision time this week: ${formatDuration(decisionTime)}.`),
    open('Open approvals', '/approvals'),
  ];
}

function referralsAnswer(world: World): AnswerBlock[] {
  const kpi = new Map(getReferralSummary(world).kpis.map((item) => [item.id, item.value]));
  const [top] = getTopReferrers(world);
  return [
    text(
      strong(`${kpi.get('referrals') ?? 0} referrals`),
      ` in the last 8 days, and ${kpi.get('admitted') ?? 0} became inpatients.`,
      top ? ` ${top.name} (${top.area}) leads with ${top.referrals}.` : '',
    ),
    note(`${kpi.get('drift') ?? 0} referrers may stop sending patients. A visit this week can help.`),
    open('Open referrals', '/referrals'),
  ];
}

function bedsAnswer(world: World): AnswerBlock[] {
  const rows = getBranchTable(world);
  const beds = sumBy(rows, (row) => row.beds);
  const occupied = sumBy(rows, (row) => row.occupied ?? 0);
  return [
    text(strong(`${formatCount(occupied)} of ${formatCount(beds)} beds`), ' are occupied across the group.'),
    {
      type: 'barList',
      title: 'Occupancy now',
      items: rows
        .map((row) => ({
          label: row.name,
          valuePct: Math.round(row.occupancyPct),
          tone: row.risk === 'high' ? ('warning' as const) : ('good' as const),
        }))
        .sort((a, b) => b.valuePct - a.valuePct),
    },
    open('Open beds', '/beds'),
  ];
}

/** A short, repeatable id, so the same question gives the same answer id. */
function hash(value: string): string {
  let result = 0;
  for (const char of value) result = (Math.imul(result, 31) + (char.codePointAt(0) ?? 0)) >>> 0;
  return result.toString(36);
}
