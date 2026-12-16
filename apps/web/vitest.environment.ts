import { builtinEnvironments, type Environment } from 'vitest/environments';

/**
 * jsdom (the pretend browser for tests) swaps in its own AbortController, which Node's Request
 * refuses. Keeping Node's version lets tests make API calls the way a real browser does.
 */
export default {
  name: 'jsdom-with-node-abort',
  transformMode: 'web',
  async setup(global, options) {
    const { AbortController, AbortSignal } = globalThis;
    const environment = await builtinEnvironments.jsdom.setup(global, options);
    Object.assign(global, { AbortController, AbortSignal });
    return environment;
  },
} satisfies Environment;
