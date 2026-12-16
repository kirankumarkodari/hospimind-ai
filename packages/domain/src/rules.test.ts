import { describe, expect, it } from 'vitest';
import {
  addDays,
  atHour,
  checkPolicy,
  createCan,
  fixedClock,
  formatDateTime,
  formatMonth,
  formatTime,
  isNearlyFull,
  isOccupied,
  istCalendar,
  riskTone,
  toIstDate,
  toIstIso,
} from './index';

const lakh = 100_000 * 100;

describe('clock', () => {
  it('is frozen on the snapshot morning', () => {
    const now = fixedClock().now();
    expect(formatDateTime(now)).toBe('Tue 8 Dec, 9:12 AM');
    expect(toIstIso(now)).toBe('2026-12-08T09:12:00+05:30');
  });

  it('uses the Indian date, not the UTC date', () => {
    expect(toIstDate(new Date('2026-12-08T20:00:00Z'))).toBe('2026-12-09');
    expect(toIstDate(addDays(fixedClock().now(), 24))).toBe('2027-01-01');
  });

  it('knows the Indian calendar at the edges', () => {
    const newYear = new Date('2026-12-31T20:00:00Z'); // 1:30 AM on 1 Jan in India
    expect(istCalendar(newYear)).toEqual({ day: 1, daysInMonth: 31, weekday: 5, hour: 1 });
    expect(formatMonth(newYear)).toBe('Jan');
    expect(toIstIso(atHour(newYear, 14))).toBe('2027-01-01T14:00:00+05:30');
    expect(istCalendar(new Date('2028-02-10T06:00:00Z')).daysInMonth).toBe(29);
  });

  it('handles midnight, noon and bad input', () => {
    expect(formatTime(fixedClock('2026-12-08T00:05:00+05:30').now())).toBe('12:05 AM');
    expect(formatTime(fixedClock('2026-12-08T12:00:00+05:30').now())).toBe('12:00 PM');
    expect(() => fixedClock('nonsense')).toThrow();
  });
});

describe('can', () => {
  it('lets the Group CEO act on every branch', () => {
    const can = createCan({ permissions: ['beds.plan.accept'], branchScope: ['*'] });
    expect(can('beds.plan.accept', 'kadapa')).toBe(true);
    expect(can('beds.plan.accept', 'all')).toBe(true);
    expect(can('claims.fix', 'kadapa')).toBe(false);
  });

  it('keeps a branch manager inside their branch', () => {
    const can = createCan({ permissions: ['beds.view'], branchScope: ['kadapa'] });
    expect(can('beds.view', 'kadapa')).toBe(true);
    expect(can('beds.view', 'nizampet')).toBe(false);
    expect(can('beds.view', 'all')).toBe(false);
    expect(can('beds.view')).toBe(true);
  });

  it('denies everything before the user has loaded', () => {
    expect(createCan(undefined)('beds.view')).toBe(false);
  });
});

describe('checkPolicy', () => {
  it('sends discounts above 10% to the owner', () => {
    expect(checkPolicy({ type: 'discount', discountPct: 10 })).toEqual({
      passesPolicy: true,
      flagged: false,
      needsOwner: false,
    });
    expect(checkPolicy({ type: 'discount', discountPct: 15 })).toEqual({
      passesPolicy: false,
      flagged: false,
      needsOwner: true,
    });
  });

  it('needs three quotes only above one lakh', () => {
    const base = { type: 'purchase', quotes: 1, priceChangePct: 0 } as const;
    expect(checkPolicy({ ...base, amountPaise: lakh }).passesPolicy).toBe(true);
    expect(checkPolicy({ ...base, amountPaise: lakh + 1 })).toEqual({
      passesPolicy: false,
      flagged: true,
      needsOwner: true,
    });
    expect(checkPolicy({ ...base, amountPaise: 2 * lakh, quotes: 3 })).toEqual({
      passesPolicy: true,
      flagged: false,
      needsOwner: true,
    });
  });

  it('flags a steep price rise even on a small purchase', () => {
    expect(
      checkPolicy({ type: 'purchase', amountPaise: lakh / 2, quotes: 3, priceChangePct: 18 }).flagged,
    ).toBe(true);
  });

  it('allows leave only when the roster is covered', () => {
    expect(checkPolicy({ type: 'leave', rosterCovered: false, seniorStaff: false }).passesPolicy).toBe(false);
    expect(checkPolicy({ type: 'leave', rosterCovered: true, seniorStaff: true })).toEqual({
      passesPolicy: true,
      flagged: false,
      needsOwner: true,
    });
  });

  it('flags overtime only when it repeats', () => {
    const base = { type: 'overtime', hoursOverCap: 18, groupWide: false } as const;
    expect(checkPolicy({ ...base, monthsOverCap: 1 })).toMatchObject({ passesPolicy: false, flagged: false });
    expect(checkPolicy({ ...base, monthsOverCap: 3 })).toMatchObject({ passesPolicy: false, flagged: true });
  });

  it('sends refunds above ₹10,000 to the owner', () => {
    expect(checkPolicy({ type: 'refund', amountPaise: 6_500_00, verified: true }).needsOwner).toBe(false);
    expect(checkPolicy({ type: 'refund', amountPaise: 12_500_00, verified: true }).needsOwner).toBe(true);
  });
});

describe('status rules', () => {
  it('does not count reserved or cleaning beds as occupied', () => {
    expect(isOccupied('dischargeDue')).toBe(true);
    expect(isOccupied('reserved')).toBe(false);
    expect(isOccupied('cleaning')).toBe(false);
  });

  it('calls a unit nearly full from 90%', () => {
    expect(isNearlyFull(9, 10)).toBe(true);
    expect(isNearlyFull(10, 12)).toBe(false);
    expect(isNearlyFull(0, 0)).toBe(false);
  });

  it('matches the claim risk colours in the design', () => {
    expect([91, 73, 66, 41, 12].map(riskTone)).toEqual(['warning', 'warning', 'caution', 'caution', 'good']);
  });
});
