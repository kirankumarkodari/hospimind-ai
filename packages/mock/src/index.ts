/** Only an app's bootstrap may import this package. Screens use the hooks from @hospimind/contracts. */
export { createHandlers, createMockFetch, type HandlerOptions } from './handlers';
export { startTicks, tick } from './ticks';
export { createWorld, type World } from './world';
