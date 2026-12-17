import { configureApi } from '@hospimind/contracts';
import { systemClock } from '@hospimind/domain';

// Expo writes the value of EXPO_PUBLIC_ settings into the code when it bundles the app.
const mode = process.env.EXPO_PUBLIC_API_MODE;

export const isMock = mode === 'mock';

/**
 * The one switch between sample data and a real server. Runs before the first screen.
 * A missing setting is an error, so a real hospital can never be shown sample data by accident.
 * `onDataChange` runs when the sample data moves by itself.
 */
export async function connectApi(onDataChange: () => void): Promise<void> {
  if (isMock) {
    const { createMockFetch, createWorld, startTicks } = await import('@hospimind/mock');
    const world = createWorld(systemClock);
    // A phone has no service worker to catch requests, so the mock takes the place of `fetch`.
    // The address is never contacted. It only has to be a complete one.
    configureApi({
      baseUrl: 'https://mock.invalid/api/v1',
      fetchImpl: createMockFetch(world, { latencyMs: 250 }),
    });
    startTicks(world, onDataChange);
    return;
  }
  const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (mode !== 'live' || !baseUrl) {
    throw new Error(
      'Set EXPO_PUBLIC_API_MODE to "mock", or to "live" together with EXPO_PUBLIC_API_BASE_URL.',
    );
  }
  configureApi({ baseUrl });
}
