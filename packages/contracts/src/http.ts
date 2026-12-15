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
  const res = await doFetch(`${config.baseUrl}${path}`, { ...init, headers });
  const text = await res.text();
  const body: unknown = text ? JSON.parse(text) : undefined;

  if (!res.ok) {
    const problem = (body as ProblemDetails | undefined) ?? { title: res.statusText, status: res.status };
    throw new ApiError({ ...problem, status: res.status });
  }
  // Orval's fetch client expects { data, status, headers }.
  return { data: body, status: res.status, headers: res.headers } as T;
}

function makeId(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
