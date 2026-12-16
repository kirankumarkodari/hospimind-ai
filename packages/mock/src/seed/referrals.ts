import type { DriftRisk, Referrer, VisitPlan } from '@hospimind/contracts';
import { addDays, formatWeekdayLong } from '@hospimind/domain';
import { lakh } from '../money';
import type { BranchId } from './branches';

type InBranch<T> = T & { branchId: BranchId };

/** Last 8 days, highest revenue first. */
export const TOP_REFERRERS: InBranch<Referrer>[] = [
  {
    id: 'ref-srinivas',
    branchId: 'nizampet',
    name: 'Dr. K. Srinivas',
    type: 'GP clinic',
    area: 'Miyapur',
    referrals: 14,
    admitted: 7,
    revenuePaise: lakh(18.6),
    trend: { direction: 'up', pct: 22 },
  },
  {
    id: 'ref-lakshmi',
    branchId: 'kukatpally',
    name: 'Lakshmi Diagnostics',
    type: 'Lab',
    area: 'KPHB',
    referrals: 19,
    admitted: 5,
    revenuePaise: lakh(12.1),
    trend: { direction: 'up', pct: 8 },
  },
  {
    id: 'ref-madhavi',
    branchId: 'nizampet',
    name: 'Dr. P. Madhavi',
    type: 'Gynaecologist',
    area: 'Bachupally',
    referrals: 9,
    admitted: 6,
    revenuePaise: lakh(10.8),
    trend: { direction: 'flat' },
  },
  {
    id: 'ref-sai',
    branchId: 'kukatpally',
    name: 'Sai Nursing Home',
    type: 'Nursing home',
    area: 'Jeedimetla',
    referrals: 7,
    admitted: 5,
    revenuePaise: lakh(9.4),
    trend: { direction: 'down', pct: 15 },
  },
  {
    id: 'ref-rahman',
    branchId: 'kadapa',
    name: 'Dr. A. Rahman',
    type: 'Physician',
    area: 'Kadapa town',
    referrals: 11,
    admitted: 4,
    revenuePaise: lakh(7.2),
    trend: { direction: 'up', pct: 5 },
  },
  {
    id: 'ref-camp',
    branchId: 'proddutur',
    name: 'Village health camp',
    type: 'Camp',
    area: 'Proddutur rural',
    referrals: 23,
    admitted: 3,
    revenuePaise: lakh(4.5),
    trend: { direction: 'new' },
  },
];

export interface ReferralRest {
  referrals: number;
  admitted: number;
  revenuePaise: number;
  /** Everyone who sent 1+ in 90 days, including the top referrers. */
  activeReferrers: number;
  /** Likely to drift, on top of the named ones in DRIFT_RISKS. */
  driftRisk: number;
}

/** Every referrer who is not in TOP_REFERRERS, added up per branch. */
export const OTHER_REFERRERS: Record<BranchId, ReferralRest> = {
  nizampet: { referrals: 24, admitted: 8, revenuePaise: lakh(18.9), activeReferrers: 71, driftRisk: 4 },
  kukatpally: { referrals: 27, admitted: 9, revenuePaise: lakh(21.3), activeReferrers: 78, driftRisk: 5 },
  kondapur: { referrals: 22, admitted: 8, revenuePaise: lakh(19.2), activeReferrers: 58, driftRisk: 3 },
  'sri-sri-prema': { referrals: 9, admitted: 3, revenuePaise: lakh(5.6), activeReferrers: 27, driftRisk: 1 },
  kadapa: { referrals: 13, admitted: 4, revenuePaise: lakh(9.1), activeReferrers: 44, driftRisk: 3 },
  proddutur: { referrals: 8, admitted: 2, revenuePaise: lakh(5.3), activeReferrers: 34, driftRisk: 2 },
};

/** `noteDaysAgo` adds a date to the end of the note. */
export const DRIFT_RISKS: (InBranch<DriftRisk> & { noteDaysAgo?: number })[] = [
  {
    id: 'drift-naresh',
    branchId: 'nizampet',
    name: 'Dr. V. Naresh',
    area: 'Chandanagar',
    note: 'Used to send 4 a month. None in 52 days.',
    riskPct: 86,
  },
  {
    id: 'drift-balaji',
    branchId: 'nizampet',
    name: 'Sri Balaji Clinic',
    area: 'Nizampet',
    note: 'Complained about a bill delay on',
    noteDaysAgo: 36,
    riskPct: 74,
  },
  {
    id: 'drift-haritha',
    branchId: 'kondapur',
    name: 'Dr. S. Haritha',
    area: 'Kondapur',
    note: 'New hospital opened 1 km from her clinic.',
    riskPct: 61,
  },
];

/** Last 8 weeks. W8 is the 7 days up to today. */
export const WEEKLY_REFERRALS = [93, 107, 90, 121, 133, 115, 146, 163];
/** The day before W8 starts. Together they are the last 8 days. */
export const REFERRALS_BEFORE_W8 = 23;

export function seedVisitPlan(openedAt: Date): VisitPlan {
  return {
    id: 'visit-ravi',
    status: 'ready',
    eyebrow: `AI visit plan · Ravi · ${formatWeekdayLong(addDays(openedAt, 1))}`,
    title: '4 visits, 23 km, best order to save time.',
    stops: [
      { time: '10:00', text: "Dr. V. Naresh: take his 3 patients' discharge notes" },
      { time: '11:30', text: 'Sri Balaji Clinic: apologise, show new 3-hour discharge' },
      { time: '2:30', text: 'Dr. K. Srinivas: thank-you, share cardiac camp dates' },
      { time: '4:00', text: 'Lakshmi Diagnostics: new direct-admission line' },
    ],
    confidencePct: 84,
    sendLabel: "Send to Ravi's phone",
  };
}
