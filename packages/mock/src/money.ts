/** Seed amounts are easier to check in the units the spec uses. Results are whole paise. */
export const rupees = (value: number): number => Math.round(value * 100);
export const lakh = (value: number): number => rupees(value * 100_000);
export const crore = (value: number): number => lakh(value * 100);
export const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);
export const sumBy = <T>(items: readonly T[], pick: (item: T) => number): number => sum(items.map(pick));
