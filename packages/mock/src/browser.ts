/** Starts the mock API in the browser. The web app calls this before its first render. */
import { systemClock } from '@hospimind/domain';
import { setupWorker } from 'msw/browser';
import { createHandlers, type HandlerOptions } from './handlers';
import { createWorld, type World } from './world';

export async function startMockApi(options: HandlerOptions = { latencyMs: 250 }): Promise<World> {
  const world = createWorld(systemClock);
  const worker = setupWorker(...createHandlers(world, options));
  // Pages and assets pass through silently; an API call without a handler is a bug worth a warning.
  await worker.start({
    quiet: true,
    onUnhandledRequest: (request, print) => {
      if (new URL(request.url).pathname.startsWith('/api/')) print.warning();
    },
  });
  return world;
}
