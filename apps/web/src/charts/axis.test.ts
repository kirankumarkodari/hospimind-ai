import { describe, expect, it } from 'vitest';
import { niceAxis } from './axis';

describe('niceAxis', () => {
  it.each([
    ['the whole group', 571, 648, [560, 600, 640]],
    ['one branch', 120, 135, [120, 125, 130, 135]],
    ['a single value', 7, 7, [7]],
  ])('picks round whole numbers for %s', (_name, min, max, ticks) => {
    const axis = niceAxis(min, max);
    expect(axis.ticks).toEqual(ticks);
    expect(axis.domain[0]).toBeLessThanOrEqual(min);
    expect(axis.domain[1]).toBeGreaterThan(max);
  });

  it('draws more lines when asked', () => {
    expect(niceAxis(0, 21, 5).ticks).toEqual([0, 5, 10, 15, 20]);
  });
});
