import { describe, expect, it } from 'vitest';
import {
  formatClipLength,
  formatCount,
  formatCrore,
  formatDuration,
  formatInr,
  formatKpi,
  formatLakhCrore,
  formatPercent,
  percentOf,
} from './index';

const rupees = (value: number): number => Math.round(value * 100);

describe('formatCount', () => {
  it.each([
    [0, '0'],
    [999, '999'],
    [1243, '1,243'],
    [145000, '1,45,000'],
    [12345678, '1,23,45,678'],
    [-1326, '-1,326'],
  ])('%d → %s', (value, text) => expect(formatCount(value)).toBe(text));
});

describe('formatInr', () => {
  it.each([
    [145000, '₹1,45,000'],
    [10520, '₹10,520'],
    [0, '₹0'],
    [99.5, '₹100'],
    [-3200, '-₹3,200'],
    [-0.2, '₹0'],
  ])('%d rupees → %s', (value, text) => expect(formatInr(rupees(value))).toBe(text));
});

describe('formatLakhCrore', () => {
  it.each([
    [62.5e5, '₹62.5 L'],
    [38e5, '₹38 L'],
    [4.96e7, '₹4.96 Cr'],
    [1.9e7, '₹1.9 Cr'],
    [41000, '₹41,000'],
    [99999, '₹99,999'],
    [1e5, '₹1 L'],
    [99.94e5, '₹99.9 L'],
    [99.96e5, '₹1 Cr'],
    [1234.5e7, '₹1,234.5 Cr'],
    [-2.3e5, '-₹2.3 L'],
  ])('%d rupees → %s', (value, text) => expect(formatLakhCrore(rupees(value))).toBe(text));
});

it('formatCrore keeps small amounts in crore', () => {
  expect(formatCrore(rupees(90e5))).toBe('₹0.9 Cr');
  expect(formatCrore(rupees(-19.6e7))).toBe('-₹19.6 Cr');
});

describe('other formats', () => {
  it('formats percentages', () => {
    expect(formatPercent(93.74)).toBe('94%');
    expect(formatPercent(93.74, 1)).toBe('93.7%');
    expect(percentOf(583, 720)).toBeCloseTo(80.97, 2);
    expect(percentOf(1, 0)).toBe(0);
  });

  it('formats durations', () => {
    expect(formatDuration(38)).toBe('38 min');
    expect(formatDuration(59.6)).toBe('1 h');
    expect(formatDuration(200)).toBe('3 h 20 m');
    expect(formatClipLength(48)).toBe('0:48');
    expect(formatClipLength(65)).toBe('1:05');
  });

  it('formats KPI values the way the designs show them', () => {
    expect(formatKpi({ value: 81, unit: 'percent' })).toBe('81%');
    expect(formatKpi({ value: 123, total: 150, unit: 'count' })).toBe('123 / 150');
    expect(formatKpi({ value: 583, total: 720, unit: 'count' }, { compact: true })).toBe('583/720');
    expect(formatKpi({ value: 4.9, previousValue: 7.4, unit: 'percent' })).toBe('7.4% → 4.9%');
    expect(formatKpi({ value: 3, prefix: '+', unit: 'count' })).toBe('+3');
    expect(formatKpi({ value: rupees(10520), unit: 'paise' })).toBe('₹10,520');
    expect(formatKpi({ value: 200, unit: 'minutes' })).toBe('3 h 20 m');
  });
});
