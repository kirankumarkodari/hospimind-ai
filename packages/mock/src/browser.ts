/** Starts the mock API in the browser. The web app calls this before its first render. */
import { systemClock } from '@hospimind/domain';
import { http } from 'msw';
import { setupWorker } from 'msw/browser';
import { createMockFetch, type MockOptions } from './handlers';
import { startTicks } from './ticks';
import { createWorld, type World } from './world';

/** `onTick` runs after each small simulated change, so the app can ask for the new numbers. */
export async function startMockApi(
  onTick: () => void,
  options: MockOptions = { latencyMs: 250 },
): Promise<World> {
  const world = createWorld(systemClock);
  const answer = createMockFetch(world, options);
  const worker = setupWorker(http.all('*/api/v1/*', ({ request }) => answer(request)));
  // Pages and assets pass through to the real network.
  await worker.start({ quiet: true, onUnhandledRequest: 'bypass' });
  startTicks(world, onTick);
  return world;
}
