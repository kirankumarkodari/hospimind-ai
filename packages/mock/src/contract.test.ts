/** Calls every operation in openapi.yaml through apiFetch and checks each reply against its schema. */
import { readFileSync } from 'node:fs';
import { apiFetch, configureApi } from '@hospimind/contracts';
import { beforeEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { createMockFetch } from './index';
import { createWorld, type World } from './world';

interface Schema {
  $ref?: string;
  type?: string;
  nullable?: boolean;
  enum?: unknown[];
  required?: string[];
  properties?: Record<string, Schema>;
  items?: Schema;
  oneOf?: Schema[];
  allOf?: Schema[];
}
interface Operation {
  operationId: string;
  responses: Record<string, { content?: Record<string, { schema: Schema }> }>;
}
interface Spec {
  paths: Record<string, Record<string, Operation>>;
  components: { schemas: Record<string, Schema> };
}

const spec = parse(readFileSync(new URL('../../contracts/openapi.yaml', import.meta.url), 'utf8')) as Spec;

/** Lists every mismatch between a value and its schema, including fields the contract does not know. */
function mismatches(value: unknown, schema: Schema, at = 'reply'): string[] {
  if (schema.$ref) {
    const name = schema.$ref.split('/').at(-1) ?? '';
    const target = spec.components.schemas[name];
    return target ? mismatches(value, target, at) : [`${at}: unknown schema ${name}`];
  }
  if (value === null) return schema.nullable ? [] : [`${at}: is null`];
  if (schema.allOf) return schema.allOf.flatMap((part) => mismatches(value, part, at));
  if (schema.oneOf) {
    const attempts = schema.oneOf.map((option) => mismatches(value, option, at));
    return attempts.some((errors) => errors.length === 0)
      ? []
      : [`${at}: matches no option`, ...attempts.flat()];
  }
  if (schema.enum && !schema.enum.includes(value)) return [`${at}: ${String(value)} is not in the enum`];
  switch (schema.type) {
    case 'array':
      if (!Array.isArray(value)) return [`${at}: is not an array`];
      return value.flatMap((item, index) => mismatches(item, schema.items ?? {}, `${at}[${index}]`));
    case 'object': {
      if (typeof value !== 'object' || Array.isArray(value)) return [`${at}: is not an object`];
      const record = value as Record<string, unknown>;
      const properties = schema.properties ?? {};
      return [
        ...(schema.required ?? []).filter((key) => !(key in record)).map((key) => `${at}.${key}: is missing`),
        ...Object.entries(record).flatMap(([key, item]) => {
          const property = properties[key];
          return property
            ? mismatches(item, property, `${at}.${key}`)
            : [`${at}.${key}: is not in the contract`];
        }),
      ];
    }
    case 'integer':
      return Number.isInteger(value) ? [] : [`${at}: ${String(value)} is not an integer`];
    case 'number':
    case 'string':
    case 'boolean':
      return typeof value === schema.type ? [] : [`${at}: is not a ${schema.type}`];
    default:
      return [];
  }
}

/** What to send for operations that need a real id or a body. */
const CALLS: Record<string, { url?: string; body?: object }> = {
  getBedBoard: { url: '/beds/board?branch=kukatpally' },
  getBedPlan: { url: '/beds/plan?branch=kukatpally' },
  getIcuForecast: { url: '/beds/icu-forecast?branch=nizampet' },
  getLikelyDischarges: { url: '/discharges/likely?branch=kadapa' },
  acceptBedPlan: { url: '/beds/plan/plan-kukatpally-er/accept' },
  runAlertAction: { url: '/alerts/alert-kadapa-cath/actions', body: { actionId: 'call-doctor' } },
  applyClaimAction: { url: '/claims/CL-88412/actions', body: { fixKey: 'attach-summary' } },
  sendRosterSuggestion: { url: '/workforce/roster-suggestions/roster-kukatpally-icu/send' },
  decideApproval: { url: '/approvals/AP-2052/decision', body: { decision: 'approve' } },
  bulkApprove: { body: { scope: 'owner' } },
  runPatternAction: { url: '/approvals/patterns/pattern-laundry/actions', body: { actionId: 'ask-quotes' } },
  sendVisitPlan: { url: '/referrals/visit-plan/visit-ravi/send' },
  askAi: { body: { question: 'Which branch will run out of ICU beds first this week?' } },
  requestExport: { url: '/exports/board-pack' },
};

const operations = Object.entries(spec.paths).flatMap(([path, methods]) =>
  Object.entries(methods).map(([method, operation]) => ({ path, method: method.toUpperCase(), operation })),
);

let world: World;
beforeEach(() => {
  world = createWorld();
  configureApi({ baseUrl: 'https://mock.test/api/v1', tenantId: 'sshh', fetchImpl: createMockFetch(world) });
});

const post = (url: string, body?: object, key?: string): Promise<unknown> =>
  apiFetch(url, {
    method: 'POST',
    body: body && JSON.stringify(body),
    headers: key ? { 'Idempotency-Key': key } : undefined,
  });

describe('every operation in the contract', () => {
  it('covers the whole contract', () => expect(operations).toHaveLength(42));

  it.each(operations)('$method $path replies as the contract says', async ({ path, method, operation }) => {
    const { url = path, body } = CALLS[operation.operationId] ?? {};
    const reply = await (method === 'POST' ? post(url, body) : apiFetch(url));
    const success = Object.entries(operation.responses).find(([status]) => status.startsWith('2'))?.[1];
    const schema = success?.content?.['application/json']?.schema;
    expect(schema).toBeDefined();
    expect(mismatches(reply, schema ?? {})).toEqual([]);
  });

  it.each(['nizampet', 'kukatpally', 'kondapur', 'sri-sri-prema', 'kadapa', 'proddutur'])(
    'every branch filter works for %s',
    async (branch) => {
      for (const { path, operation } of operations.filter(({ method }) => method === 'GET')) {
        const schema = operation.responses['200']?.content?.['application/json']?.schema ?? {};
        expect(mismatches(await apiFetch(`${path}?branch=${branch}`), schema, path)).toEqual([]);
      }
    },
  );

  it.each([
    'What is our occupancy?',
    'ఈ నెల ఆదాయం టార్గెట్ చేరుతుందా?',
    'Who is absent today?',
    'Top 5 unpaid claims',
    'How many approvals are waiting?',
    'Who are our top referrers?',
    'What is the weather?',
  ])('answers "%s" with valid blocks', async (question) => {
    const reply = await post('/ai/ask', { question });
    expect(mismatches(reply, { $ref: '#/components/schemas/AskResponse' })).toEqual([]);
  });
});

describe('errors and retries', () => {
  it.each([
    ['an unknown branch', () => apiFetch('/beds/board?branch=mars'), 404],
    ['a missing branch', () => apiFetch('/beds/board'), 400],
    ['a bad filter', () => apiFetch('/approvals?type=gifts'), 400],
    ['overtime, which belongs to attendance', () => apiFetch('/approvals?type=overtime'), 400],
    ['an unknown claim', () => post('/claims/CL-1/actions', { fixKey: 'submit' }), 404],
    ['the wrong fix', () => post('/claims/CL-88412/actions', { fixKey: 'submit' }), 422],
    ['a missing body', () => post('/approvals/bulk-approve'), 400],
    ['a bad decision', () => post('/approvals/AP-2052/decision', { decision: 'maybe' }), 400],
    ['an unknown path', () => apiFetch('/nope'), 404],
  ])('answers %s with ProblemDetails', async (_, call, status) => {
    await expect(call()).rejects.toMatchObject({ name: 'ApiError', status });
  });

  it('replays the first reply when a POST is retried with the same key', async () => {
    const first = await post('/approvals/bulk-approve', { scope: 'owner' }, 'key-1');
    expect(first).toMatchObject({ approvedCount: 3 });
    expect(await post('/approvals/bulk-approve', { scope: 'owner' }, 'key-1')).toEqual(first);
    expect(await post('/approvals/bulk-approve', { scope: 'owner' }, 'key-2')).toMatchObject({
      approvedCount: 0,
    });
  });

  it('refuses to change a decision that is already made', async () => {
    await post('/approvals/AP-2052/decision', { decision: 'approve' });
    await expect(post('/approvals/AP-2052/decision', { decision: 'decline' })).rejects.toMatchObject({
      status: 409,
    });
  });
});
