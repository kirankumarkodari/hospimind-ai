import { configureApi } from '@hospimind/contracts';

export const isMock = import.meta.env.VITE_API_MODE === 'mock';

/**
 * The one switch between sample data and a real server. Runs before the first render.
 * A missing setting is an error, so a real hospital can never be shown sample data by accident.
 * `onDataChange` runs when the sample data moves by itself. With a real server, the app simply
 * asks again every minute (queryClient.ts).
 */
export async function connectApi(onDataChange: () => void): Promise<void> {
  if (isMock) {
    // Loaded only here, so the sample data is never downloaded in live mode.
    const { startMockApi } = await import('@hospimind/mock/browser');
    await startMockApi(onDataChange);
    return;
  }
  const baseUrl = import.meta.env.VITE_API_BASE_URL;
  if (import.meta.env.VITE_API_MODE !== 'live' || !baseUrl) {
    throw new Error('Set VITE_API_MODE to "mock", or to "live" together with VITE_API_BASE_URL.');
  }
  configureApi({ baseUrl });
}
