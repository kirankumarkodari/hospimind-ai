import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { acceptBedPlan, ApiError, apiFetch, configureApi, getBedBoard } from './index';

const fetchImpl = vi.fn<typeof fetch>();

function reply(body: unknown, status = 200): void {
  fetchImpl.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
}

function lastCall(): { url: string; init: RequestInit; headers: Headers } {
  const [url, init] = fetchImpl.mock.lastCall ?? [];
  return { url: String(url), init: init ?? {}, headers: new Headers(init?.headers) };
}

beforeEach(() => {
  fetchImpl.mockReset();
  configureApi({ baseUrl: 'https://example.test/api/v1', tenantId: 'sshh', fetchImpl });
});
afterEach(() => configureApi({ getAccessToken: undefined }));

describe('apiFetch', () => {
  it('returns the response body itself', async () => {
    reply({ branchId: 'kukatpally' });
    await expect(getBedBoard({ branch: 'kukatpally' })).resolves.toEqual({ branchId: 'kukatpally' });
    expect(lastCall().url).toBe('https://example.test/api/v1/beds/board?branch=kukatpally');
  });

  it('sends the tenant and access token', async () => {
    configureApi({ getAccessToken: () => 'abc' });
    reply({});
    await apiFetch('/me');
    expect(lastCall().headers.get('X-Tenant-Id')).toBe('sshh');
    expect(lastCall().headers.get('Authorization')).toBe('Bearer abc');
    expect(lastCall().headers.has('Idempotency-Key')).toBe(false);
  });

  it('adds an idempotency key to writes, and keeps one the caller set', async () => {
    reply({});
    await acceptBedPlan('p1');
    expect(lastCall().headers.get('Idempotency-Key')).toBeTruthy();
    reply({});
    await acceptBedPlan('p1', { headers: { 'Idempotency-Key': 'mine' } });
    expect(lastCall().headers.get('Idempotency-Key')).toBe('mine');
  });

  it('turns ProblemDetails into ApiError', async () => {
    reply({ title: 'Conflict', status: 409, detail: 'Plan already accepted' }, 409);
    const error: unknown = await acceptBedPlan('p1').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, message: 'Plan already accepted' });
  });

  it('still throws ApiError when the error page is HTML', async () => {
    fetchImpl.mockResolvedValueOnce(new Response('<h1>Bad gateway</h1>', { status: 502 }));
    await expect(apiFetch('/me')).rejects.toMatchObject({ name: 'ApiError', status: 502 });
  });

  it('reports a network failure as ApiError with status 0', async () => {
    fetchImpl.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(apiFetch('/me')).rejects.toMatchObject({ name: 'ApiError', status: 0 });
  });

  it('lets a cancelled request stay an AbortError', async () => {
    const controller = new AbortController();
    controller.abort();
    fetchImpl.mockRejectedValueOnce(new DOMException('Aborted', 'AbortError'));
    await expect(apiFetch('/me', { signal: controller.signal })).rejects.toMatchObject({
      name: 'AbortError',
    });
  });
});
