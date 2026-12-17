/**
 * Formatting for numbers, money and durations. Grouping is done by hand because
 * Intl's en-IN support differs between browsers and React Native engines.
 */
const PAISE_PER_RUPEE = 100;
const RUPEES_PER_LAKH = 100_000;
const LAKH_PER_CRORE = 100;

/** 145000 → "1,45,000" (last three digits, then pairs). */
export function formatCount(value: number): string {
  const rounded = Math.round(value);
  const digits = Math.abs(rounded).toString();
  const head = digits.slice(0, -3);
  const tail = digits.slice(-3);
  const grouped = head ? `${head.replace(/\B(?=(\d{2})+$)/g, ',')},${tail}` : tail;
  return rounded < 0 ? `-${grouped}` : grouped;
}

/** Exact rupees: 14500000 paise → "₹1,45,000". Paise are rounded to the nearest rupee. */
export function formatInr(paise: number): string {
  const rupees = Math.round(paise / PAISE_PER_RUPEE);
  return `${rupees < 0 ? '-' : ''}₹${formatCount(Math.abs(rupees))}`;
}

/** Short money: "₹62.5 L", "₹4.96 Cr". Amounts under one lakh stay exact: "₹41,000". */
export function formatLakhCrore(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const rupees = Math.round(Math.abs(paise) / PAISE_PER_RUPEE);
  if (rupees < RUPEES_PER_LAKH) return `${sign}₹${formatCount(rupees)}`;

  const lakh = roundTo(rupees / RUPEES_PER_LAKH, 1);
  // Checked after rounding, so 99.96 L reads "₹1 Cr" and never "₹100 L".
  if (lakh < LAKH_PER_CRORE) return `${sign}₹${lakh} L`;

  return formatCrore(paise);
}

/** Always in crore, for sentences that compare crore figures: "₹0.9 Cr short of ₹20.5 Cr". */
export function formatCrore(paise: number): string {
  const rupees = Math.abs(paise) / PAISE_PER_RUPEE;
  const crore = roundTo(rupees / RUPEES_PER_LAKH / LAKH_PER_CRORE, 2);
  const [whole = '0', decimals] = crore.toString().split('.');
  return `${paise < 0 ? '-' : ''}₹${formatCount(Number(whole))}${decimals ? `.${decimals}` : ''} Cr`;
}

/** 93.74 → "94%"; with digits = 1 → "93.7%". Trailing zeros are dropped. */
export function formatPercent(value: number, digits = 0): string {
  return `${roundTo(value, digits)}%`;
}

/** 38 → "38 min", 200 → "3 h 20 m", 120 → "2 h". */
export function formatDuration(minutes: number): string {
  const total = Math.round(minutes);
  if (total < 60) return `${total} min`;
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? `${hours} h ${rest} m` : `${hours} h`;
}

/** 48 seconds → "0:48". */
export function formatClipLength(seconds: number): string {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, '0')}`;
}

/** Share of a total as a percentage; 0 when the total is 0. */
export function percentOf(part: number, total: number): number {
  return total === 0 ? 0 : (part / total) * 100;
}

export function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/** The parts of the contract's Kpi that decide how its number reads. */
export interface KpiNumber {
  value: number;
  unit: 'count' | 'percent' | 'paise' | 'minutes';
  total?: number;
  previousValue?: number;
  prefix?: string;
}

/** "81%", "₹62.5 L", "+3", "123 / 150", "7.4% → 4.9%". `compact` writes "123/150", for narrow phone tiles. */
export function formatKpi(kpi: KpiNumber, { compact = false }: { compact?: boolean } = {}): string {
  const one = (value: number): string => {
    switch (kpi.unit) {
      case 'count':
        return formatCount(value);
      case 'percent':
        return formatPercent(value, 1);
      case 'paise':
        return formatLakhCrore(value);
      case 'minutes':
        return formatDuration(value);
    }
  };
  const main = `${kpi.prefix ?? ''}${one(kpi.value)}`;
  if (kpi.previousValue !== undefined) return `${one(kpi.previousValue)} → ${main}`;
  if (kpi.total !== undefined) return `${main}${compact ? '/' : ' / '}${one(kpi.total)}`;
  return main;
}
