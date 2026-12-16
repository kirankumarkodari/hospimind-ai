import type { ClaimRisk, LeakageItem } from '@hospimind/contracts';
import { crore, lakh, rupees } from '../money';
import type { BranchId, BranchState } from './branches';

const FIXES = {
  'attach-summary': 'Attach summary',
  'request-invoice': 'Request invoice',
  'pull-lis': 'Pull from LIS',
  'fix-code': 'Fix code',
  'send-enhancement': 'Send enhancement',
  submit: 'Submit',
} as const;

type ClaimRow = [
  no: number,
  caseLabel: string,
  branchId: BranchId,
  payer: string,
  rupees: number,
  riskPct: number,
  reason: string,
  fix: keyof typeof FIXES,
];

/** Newest first. The first six are drawn in the design. */
const CLAIMS: ClaimRow[] = [
  [
    88412,
    'Knee replacement',
    'kukatpally',
    'Aarogyasri',
    145_000,
    91,
    'Discharge summary not attached',
    'attach-summary',
  ],
  [
    88407,
    'Angioplasty',
    'nizampet',
    'Star Health',
    210_000,
    84,
    'Stent invoice missing barcode',
    'request-invoice',
  ],
  [88398, 'Dengue', 'kondapur', 'CGHS', 62_000, 73, 'Platelet reports not in file', 'pull-lis'],
  [88391, 'C-section', 'kadapa', 'Aarogyasri', 48_000, 66, 'Package code mismatch', 'fix-code'],
  [
    88385,
    'Fracture fixation',
    'proddutur',
    'Care Health',
    96_000,
    41,
    'Pre-auth amount lower than bill',
    'send-enhancement',
  ],
  [88380, 'Pneumonia', 'kukatpally', 'Corporate', 54_000, 12, 'All documents present', 'submit'],
  [
    88374,
    'Bypass surgery',
    'nizampet',
    'Aarogyasri',
    685_000,
    58,
    'Discharge summary not attached',
    'attach-summary',
  ],
  [
    88369,
    'Valve replacement',
    'nizampet',
    'Star Health',
    590_000,
    54,
    'Valve invoice not in file',
    'request-invoice',
  ],
  [
    88361,
    'Bilateral knee replacement',
    'kondapur',
    'CGHS',
    545_000,
    52,
    'Discharge summary not attached',
    'attach-summary',
  ],
  [
    88355,
    'Spinal fusion',
    'kukatpally',
    'Aarogyasri',
    510_000,
    47,
    'Implant invoice not in file',
    'request-invoice',
  ],
  [
    88342,
    'Polytrauma, 14-day stay',
    'kadapa',
    'Aarogyasri',
    480_000,
    45,
    'Discharge summary not attached',
    'attach-summary',
  ],
  [
    88337,
    'Stroke, ICU stay',
    'kukatpally',
    'Star Health',
    429_000,
    43,
    'Lab reports not in file',
    'pull-lis',
  ],
];

export function seedClaims(branches: readonly BranchState[]): ClaimRisk[] {
  return CLAIMS.map(([no, caseLabel, branchId, payer, amount, riskPct, reason, key]) => ({
    id: `CL-${no}`,
    claimNo: `CL-${no}`,
    caseLabel,
    branchId,
    branchName: branches.find((branch) => branch.id === branchId)?.name ?? branchId,
    payer,
    amountPaise: rupees(amount),
    riskPct,
    reason,
    fix: { key, label: FIXES[key] },
    status: 'open',
  }));
}

export interface PayerLedger {
  id: string;
  name: string;
  claims: number;
  pendingPaise: number;
  over30DaysPaise: number;
  over60DaysPaise: number;
  avgDaysToPay: number;
}

/** Every open claim, by payer. */
export const PAYERS: PayerLedger[] = [
  {
    id: 'aarogyasri',
    name: 'Aarogyasri',
    claims: 164,
    pendingPaise: crore(2.65),
    over30DaysPaise: lakh(95),
    over60DaysPaise: lakh(41),
    avgDaysToPay: 47,
  },
  {
    id: 'star-health',
    name: 'Star Health',
    claims: 86,
    pendingPaise: crore(1.27),
    over30DaysPaise: lakh(32),
    over60DaysPaise: lakh(6),
    avgDaysToPay: 19,
  },
  {
    id: 'cghs',
    name: 'CGHS',
    claims: 58,
    pendingPaise: lakh(93),
    over30DaysPaise: lakh(40),
    over60DaysPaise: lakh(22),
    avgDaysToPay: 52,
  },
  {
    id: 'others',
    name: 'Other payers',
    claims: 104,
    pendingPaise: crore(1.35),
    over30DaysPaise: lakh(23),
    over60DaysPaise: lakh(8),
    avgDaysToPay: 24,
  },
];

/** A normal day's billing and beds, Sunday first. Today's figures come from the branches instead. */
export const USUAL_DAYS = [
  { billedPaise: lakh(55.6), occupiedBeds: 588 },
  { billedPaise: lakh(63.4), occupiedBeds: 591 },
  { billedPaise: lakh(62.1), occupiedBeds: 586 },
  { billedPaise: lakh(63.4), occupiedBeds: 591 },
  { billedPaise: lakh(64.0), occupiedBeds: 594 },
  { billedPaise: lakh(63.2), occupiedBeds: 592 },
  { billedPaise: lakh(61.8), occupiedBeds: 590 },
] as const;

export const REVENUE = {
  lastMonthPaise: crore(18.4),
  lastMonthArpobPaise: rupees(10_204),
  /** For a month of 31 days. Shorter months get a smaller target. */
  targetFor31DaysPaise: crore(20.5),
  /** Expected billing for each day still to come this month: ₹14.64 Cr over the 23 days after 8 Dec. */
  expectedPerDayPaise: crore(14.64) / 23,
  forecastRangePaise: crore(0.8),
  collectedToday: [
    { mode: 'cash', paise: lakh(6.2) },
    { mode: 'UPI', paise: lakh(14.8) },
    { mode: 'card', paise: lakh(11.4) },
    { mode: 'insurer', paise: lakh(16.2) },
  ],
  denialRatePct: { now: 7.4, expected: 4.9 },
};

export const LEAKAGE: LeakageItem[] = [
  {
    id: 'unbilled',
    title: 'Services given, not billed',
    detail: '17 items · ICU consumables, Nizampet',
    amountPaise: lakh(2.3),
    severity: 'urgent',
  },
  {
    id: 'open-bills',
    title: 'Discharged, bill not closed',
    detail: '6 patients · older than 48 h',
    amountPaise: lakh(3.4),
    severity: 'urgent',
  },
  {
    id: 'discounts',
    title: 'Discounts above pattern',
    detail: '2 bills, same cashier, same shift',
    amountPaise: rupees(41_000),
    severity: 'watch',
    confidencePct: 82,
  },
  {
    id: 'packages',
    title: 'Package overruns',
    detail: '4 patients over package cost',
    amountPaise: rupees(68_400),
    severity: 'watch',
  },
];
