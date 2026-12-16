import { builtinEnvironments, type Environment } from 'vitest/environments';

class NoResize {
  observe() {}
  unobserve() {}
  disconnect() {}
}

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
    // jsdom does no layout, so it has no ResizeObserver. Recharts only needs it to exist.
    Object.assign(global, { ResizeObserver: NoResize });
    // jsdom knows <dialog> but not how to open or close it.
    Object.assign(global.HTMLDialogElement.prototype, {
      showModal(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
      close(this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    });
    return environment;
  },
} satisfies Environment;
