/**
 * The single HTTP entry point for every generated hook.
 * Mock vs live is decided only by `configureApi({ baseUrl })`:
 *   - mock: baseUrl '/api/v1' on the same origin, intercepted by MSW
 *   - live: baseUrl 'https://<gateway>/api/v1'
 */
export interface ApiConfig {
  baseUrl: string;
  /** Returns an OIDC access token (live mode). */
  getAccessToken?: () => Promise<string | null> | string | null;
  /** Tenant id; the gateway also derives it from the token. */
  tenantId?: string;
  /** Custom fetch (tests, React Native mock transport). */
  fetchImpl?: typeof fetch;
}

let config: ApiConfig = { baseUrl: '/api/v1' };

export function configureApi(next: Partial<ApiConfig>): void {
  config = { ...config, ...next };
}

export function getApiConfig(): Readonly<ApiConfig> {
  return config;
}

export interface ProblemDetails {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  traceId?: string;
}

export class ApiError extends Error {
  constructor(public readonly problem: ProblemDetails) {
    super(problem.detail ?? problem.title);
    this.name = 'ApiError';
  }
  get status(): number {
    return this.problem.status;
  }
}

const SERVER_PREFIX = '/api/v1';

export async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const path = url.startsWith(SERVER_PREFIX) ? url.slice(SERVER_PREFIX.length) : url;
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (config.tenantId) headers.set('X-Tenant-Id', config.tenantId);
  const token = await config.getAccessToken?.();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.method && init.method !== 'GET' && !headers.has('Idempotency-Key')) {
    headers.set('Idempotency-Key', makeId());
  }

  const doFetch = config.fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await doFetch(`${config.baseUrl}${path}`, { ...init, headers });
  } catch (cause) {
    // Cancelled queries must stay AbortErrors so TanStack Query can ignore them.
    if (init.signal?.aborted) throw cause;
    throw new ApiError({ title: 'Could not reach the server', status: 0 });
  }
  const text = await res.text();
  const body = parseJson(text);

  if (!res.ok) {
    const problem = isProblem(body) ? body : { title: res.statusText || `HTTP ${res.status}` };
    throw new ApiError({ ...problem, status: res.status });
  }
  if (body === undefined && text) {
    throw new ApiError({ title: 'The server sent a reply that is not JSON', status: res.status });
  }
  return body as T;
}

/** Orval picks this up by name: every generated hook types its `error` as ApiError. */
export type ErrorType<_Problem = unknown> = ApiError;

/** Returns undefined for an empty or non-JSON body (e.g. an HTML error page from a proxy). */
function parseJson(text: string): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

function isProblem(body: unknown): body is ProblemDetails {
  return typeof body === 'object' && body !== null && 'title' in body;
}

function makeId(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
