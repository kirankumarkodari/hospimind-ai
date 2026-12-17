import { configureApi, getBriefing } from '@hospimind/contracts';
import { createMockFetch, createWorld } from '@hospimind/mock';
import { routeFor } from './routeFor';

describe('routeFor', () => {
  it.each([
    ['/beds?branch=nizampet', '/bed-plan?branch=nizampet'],
    ['/revenue', '/claims'],
    ['/approvals', '/approvals'],
    // The phone has no screen for these.
    ['/beds', undefined],
    ['/command', undefined],
    [undefined, undefined],
  ])('turns %s into %s', (target, route) => {
    expect(routeFor(target)).toBe(route);
  });

  it('knows a phone screen for every line of the briefing', async () => {
    configureApi({ baseUrl: 'http://mock.test/api/v1', fetchImpl: createMockFetch(createWorld()) });
    const { items } = await getBriefing();
    expect(items).toHaveLength(3);
    for (const { action } of items) expect(routeFor(action?.target)).toBeDefined();
  });
});
