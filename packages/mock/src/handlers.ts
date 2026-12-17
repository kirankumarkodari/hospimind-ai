/**
 * The mock API: one route per operation in openapi.yaml. A route only reads the request and calls a function.
 *
 * Plain code on purpose. MSW needs features that only browsers have and crashes on a phone, so it
 * may only be imported in browser.ts.
 */
import type {
  AskRequest,
  BulkApproveRequest,
  ClaimActionRequest,
  DecisionRequest,
  ListApprovalsParams,
  PeriodParameter,
  RunActionRequest,
} from '@hospimind/contracts';
import { askAi } from './ask';
import { MockApiError } from './errors';
import {
  acceptBedPlan,
  applyClaimAction,
  bulkApprove,
  decideApproval,
  requestExport,
  runAlertAction,
  runPatternAction,
  sendRosterSuggestion,
  sendVisitPlan,
} from './mutations';
import { APPROVAL_RULES } from './seed/approvals';
import { LEAKAGE } from './seed/revenue';
import { getApprovalPatterns, getApprovalsSummary, listApprovals } from './selectors/approvals';
import { getBriefing, getHomeSummary, getNotifications } from './selectors/home';
import {
  getAlerts,
  getBedBoard,
  getBedForecast,
  getBedPlan,
  getBranches,
  getBranchTable,
  getDashboardSummary,
  getIcuForecast,
  getLikelyDischarges,
  getNetworkHealth,
} from './selectors/operations';
import {
  getDriftRisk,
  getReferralSummary,
  getTopReferrers,
  getVisitPlan,
  getWeeklyReferrals,
} from './selectors/referrals';
import { getPayerSummary, getRevenueProjection, getRevenueSummary } from './selectors/revenue';
import {
  getAttendanceByCategory,
  getRosterSuggestions,
  getStaffingForecast,
  getWorkforceAttention,
  getWorkforceSummary,
} from './selectors/workforce';
import type { World } from './world';

export interface MockOptions {
  /** Pretend network time, so loading states are visible in the demo. */
  latencyMs?: number;
}

interface Call {
  /** A path parameter. */
  id: (name: string) => string;
  query: URLSearchParams;
  body: () => Promise<unknown>;
}

interface Route {
  method: 'GET' | 'POST';
  /** The path split at "/". A part that starts with ":" matches anything. */
  parts: readonly string[];
  run: (call: Call) => unknown;
  status: number;
}

const PREFIX = '/api/v1';

const route = (method: Route['method'], path: string, run: Route['run'], status = 200): Route => ({
  method,
  parts: path.split('/'),
  run,
  status,
});
const get = (path: string, run: Route['run']): Route => route('GET', path, run);
const post = (path: string, run: Route['run'], status?: number): Route => route('POST', path, run, status);

function createRoutes(world: World): Route[] {
  return [
    get('/me', () => world.me),
    get('/branches', () => getBranches(world)),
    get('/notifications', () => getNotifications(world)),
    get('/briefing', () => getBriefing(world)),
    get('/home/summary', () => getHomeSummary(world)),

    get('/dashboard/summary', ({ query }) => getDashboardSummary(world, optional(query, 'branch'))),
    get('/dashboard/network-health', () => getNetworkHealth(world)),
    get('/dashboard/branches', () => getBranchTable(world)),
    get('/forecasts/beds', ({ query }) =>
      getBedForecast(world, optional(query, 'branch'), integer(query, 'days', 7, 1, 14)),
    ),
    get('/alerts', ({ query }) => getAlerts(world, optional(query, 'branch'))),
    post('/alerts/:alertId/actions', async ({ id, body }) =>
      runAlertAction(world, id('alertId'), fields<RunActionRequest>(await body(), 'actionId')),
    ),

    get('/beds/board', ({ query }) => getBedBoard(world, required(query, 'branch'))),
    get('/beds/plan', ({ query }) => getBedPlan(world, required(query, 'branch'))),
    post('/beds/plan/:planId/accept', ({ id }) => acceptBedPlan(world, id('planId'))),
    get('/beds/icu-forecast', ({ query }) =>
      getIcuForecast(world, required(query, 'branch'), integer(query, 'hours', 24, 0, 24)),
    ),
    get('/discharges/likely', ({ query }) => getLikelyDischarges(world, required(query, 'branch'))),

    get('/revenue/summary', ({ query }) =>
      getRevenueSummary(world, oneOf<PeriodParameter>(query, 'period', ['today', 'week', 'month'])),
    ),
    get('/revenue/projection', () => getRevenueProjection(world)),
    get('/revenue/leakage', () => LEAKAGE),
    get('/claims/at-risk', () => world.claims),
    post('/claims/:claimId/actions', async ({ id, body }) =>
      applyClaimAction(world, id('claimId'), fields<ClaimActionRequest>(await body(), 'fixKey')),
    ),
    get('/claims/payer-summary', () => getPayerSummary(world)),

    get('/workforce/summary', ({ query }) => getWorkforceSummary(world, optional(query, 'branch'))),
    get('/workforce/staffing-forecast', ({ query }) => getStaffingForecast(world, optional(query, 'branch'))),
    get('/workforce/attendance-by-category', ({ query }) =>
      getAttendanceByCategory(world, optional(query, 'branch')),
    ),
    get('/workforce/roster-suggestions', ({ query }) =>
      getRosterSuggestions(world, optional(query, 'branch')),
    ),
    post('/workforce/roster-suggestions/:suggestionId/send', ({ id }) =>
      sendRosterSuggestion(world, id('suggestionId')),
    ),
    get('/workforce/attention', ({ query }) => getWorkforceAttention(world, optional(query, 'branch'))),

    get('/approvals', ({ query }) => listApprovals(world, approvalFilters(query))),
    get('/approvals/summary', () => getApprovalsSummary(world)),
    get('/approvals/rules', () => APPROVAL_RULES),
    get('/approvals/patterns', () => getApprovalPatterns(world)),
    post('/approvals/bulk-approve', async ({ body }) => {
      const request = fields<BulkApproveRequest>(await body(), 'scope');
      if (request.scope !== 'owner' && request.scope !== 'all') badRequest('"scope" must be owner or all');
      return bulkApprove(world, request);
    }),
    post('/approvals/patterns/:patternId/actions', async ({ id, body }) =>
      runPatternAction(world, id('patternId'), fields<RunActionRequest>(await body(), 'actionId')),
    ),
    post('/approvals/:approvalId/decision', async ({ id, body }) => {
      const request = fields<DecisionRequest>(await body(), 'decision');
      if (request.decision !== 'approve' && request.decision !== 'decline') {
        badRequest('"decision" must be approve or decline');
      }
      return decideApproval(world, id('approvalId'), request);
    }),

    get('/referrals/summary', ({ query }) => getReferralSummary(world, optional(query, 'branch'))),
    get('/referrals/top', ({ query }) => getTopReferrers(world, optional(query, 'branch'))),
    get('/referrals/drift-risk', ({ query }) => getDriftRisk(world, optional(query, 'branch'))),
    get('/referrals/weekly', ({ query }) => getWeeklyReferrals(world, optional(query, 'branch'))),
    get('/referrals/visit-plan', ({ query }) => getVisitPlan(world, optional(query, 'branch'))),
    post('/referrals/visit-plan/:planId/send', ({ id }) => sendVisitPlan(world, id('planId'))),

    post('/ai/ask', async ({ body }) => askAi(world, fields<AskRequest>(await body(), 'question'))),
    post('/exports/:kind', ({ id }) => requestExport(world, id('kind')), 202),
  ];
}

/**
 * A `fetch` that never leaves the app. Pass it to `configureApi({ fetchImpl })`, with a complete
 * address as the `baseUrl`. The phone and the tests do that. In the browser, MSW calls it.
 */
export function createMockFetch(world: World, { latencyMs = 0 }: MockOptions = {}): typeof fetch {
  const routes = createRoutes(world);
  /** Replies already given per idempotency key: a retried POST must not act twice. */
  const replies = new Map<string, { body: unknown; status: number }>();

  return async (input, init) => {
    const request = new Request(input, init);
    const { pathname, searchParams } = new URL(request.url);
    if (latencyMs > 0) await new Promise((resolve) => setTimeout(resolve, latencyMs));

    const found = findRoute(routes, request.method, pathname);
    if (!found) return problem('No mock for this request', 404, request.url);

    const key = request.method === 'POST' ? request.headers.get('Idempotency-Key') : null;
    const replayKey = key && `${pathname} ${key}`;
    const earlier = replayKey ? replies.get(replayKey) : undefined;
    if (earlier) return json(earlier.body, earlier.status);
    try {
      const result = await found.route.run({
        id: found.id,
        query: searchParams,
        body: () => request.json().catch(() => badRequest('The request body is not valid JSON')),
      });
      // Copied, so later changes to the world never reach into a stored reply.
      const body = copyJson(result);
      if (replayKey) replies.set(replayKey, { body, status: found.route.status });
      return json(body, found.route.status);
    } catch (error) {
      if (!(error instanceof MockApiError)) throw error;
      return problem(error.title, error.status, error.message);
    }
  };
}

function findRoute(routes: readonly Route[], method: string, pathname: string) {
  if (!pathname.startsWith(`${PREFIX}/`)) return undefined;
  const parts = pathname.slice(PREFIX.length).split('/');
  const found = routes.find(
    (item) =>
      item.method === method &&
      item.parts.length === parts.length &&
      item.parts.every((part, index) => part.startsWith(':') || part === parts[index]),
  );
  if (!found) return undefined;
  const id = (name: string): string => decodeURIComponent(parts[found.parts.indexOf(`:${name}`)] ?? '');
  return { route: found, id };
}

// Not `Response.json()`, which React Native does not have.
function json(body: unknown, status: number, type = 'application/json'): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': type } });
}

function problem(title: string, status: number, detail: string): Response {
  return json({ title, status, detail }, status, 'application/problem+json');
}

// ---- Reading requests ----

function badRequest(detail: string): never {
  throw new MockApiError(400, 'Bad request', detail);
}

function copyJson(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value)) as unknown;
}

const optional = (query: URLSearchParams, name: string): string | undefined => query.get(name) ?? undefined;

function required(query: URLSearchParams, name: string): string {
  return query.get(name) ?? badRequest(`"${name}" is required`);
}

function integer(query: URLSearchParams, name: string, fallback: number, min: number, max: number): number {
  const raw = query.get(name);
  if (raw === null) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max)
    badRequest(`"${name}" must be from ${min} to ${max}`);
  return value;
}

function oneOf<T extends string>(query: URLSearchParams, name: string, allowed: readonly T[]): T | undefined {
  const raw = query.get(name);
  if (raw === null) return undefined;
  return allowed.find((item) => item === raw) ?? badRequest(`"${name}" must be one of ${allowed.join(', ')}`);
}

/** Checks that the named field is a string. The contract types describe the rest. */
function fields<T extends object>(body: unknown, name: keyof T & string): T {
  if (
    typeof body !== 'object' ||
    body === null ||
    typeof (body as Record<string, unknown>)[name] !== 'string'
  ) {
    badRequest(`"${name}" is required`);
  }
  return body as T;
}

function approvalFilters(query: URLSearchParams): ListApprovalsParams {
  const needsOwner = oneOf(query, 'needsOwner', ['true', 'false']);
  return {
    type: oneOf(query, 'type', ['all', 'discount', 'purchase', 'refund']),
    status: oneOf(query, 'status', ['pending', 'approved', 'declined', 'all']),
    needsOwner: needsOwner === undefined ? undefined : needsOwner === 'true',
    cursor: optional(query, 'cursor'),
    limit: integer(query, 'limit', 50, 1, 200),
  };
}
