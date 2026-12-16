import type { DriftRisk, Referrer, VisitPlan } from '@hospimind/contracts';
import { addDays, formatWeekdayLong } from '@hospimind/domain';
import { lakh } from '../money';
import { BRANCH_IDS, type BranchId } from './branches';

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

type ReferrerRow = [
  name: string,
  type: string,
  area: string,
  referrals: number,
  admitted: number,
  revenueLakh: number,
  trend: Referrer['trend'],
];

/**
 * Smaller referrers, so every branch has a list of its own. Each brings in less than anyone in
 * TOP_REFERRERS, so the group's top six stay as designed. OTHER_REFERRERS already counts them.
 */
const LOCAL_REFERRER_ROWS: Record<BranchId, ReferrerRow[]> = {
  nizampet: [
    ['Dr. M. Swapna', 'Paediatrician', 'Pragathi Nagar', 5, 2, 4.2, { direction: 'up', pct: 10 }],
    ['City Care Clinic', 'GP clinic', 'Nizampet', 4, 1, 2.6, { direction: 'flat' }],
  ],
  kukatpally: [
    ['Dr. T. Anil', 'Orthopaedic', 'Moosapet', 4, 2, 4.3, { direction: 'up', pct: 6 }],
    ['Anjali Polyclinic', 'Polyclinic', 'Balanagar', 5, 1, 3.1, { direction: 'down', pct: 9 }],
  ],
  kondapur: [
    ['Dr. R. Kavitha', 'Physician', 'Gachibowli', 5, 2, 4.4, { direction: 'up', pct: 12 }],
    ['Maple Diagnostics', 'Lab', 'Madhapur', 6, 1, 3.8, { direction: 'flat' }],
    ['Dr. N. Suresh', 'Cardiologist', 'Kothaguda', 3, 2, 3.6, { direction: 'up', pct: 4 }],
    ['Green Valley Clinic', 'GP clinic', 'Hafeezpet', 3, 1, 2.2, { direction: 'down', pct: 7 }],
  ],
  'sri-sri-prema': [
    ['Dr. L. Padma', 'Physiotherapist', 'Beeramguda', 3, 1, 2.1, { direction: 'up', pct: 5 }],
    ['Asha Care Home', 'Care home', 'Patancheru', 3, 1, 1.8, { direction: 'flat' }],
    ['Dr. G. Mohan', 'Neurologist', 'Lingampally', 1, 1, 1.2, { direction: 'new' }],
  ],
  kadapa: [
    ['Dr. S. Basha', 'GP clinic', 'Pulivendula', 4, 1, 3.2, { direction: 'up', pct: 9 }],
    ['Pennar Labs', 'Lab', 'Kadapa town', 3, 1, 2.4, { direction: 'flat' }],
    ['Sunrise Clinic', 'GP clinic', 'Rajampet', 2, 1, 1.9, { direction: 'down', pct: 11 }],
  ],
  proddutur: [
    ['Dr. C. Obul Reddy', 'Physician', 'Jammalamadugu', 3, 1, 2.7, { direction: 'up', pct: 3 }],
    ['Sai Scan Centre', 'Lab', 'Proddutur town', 3, 1, 1.9, { direction: 'flat' }],
  ],
};

export const LOCAL_REFERRERS: InBranch<Referrer>[] = BRANCH_IDS.flatMap((branchId) =>
  LOCAL_REFERRER_ROWS[branchId].map(([name, type, area, referrals, admitted, revenueLakh, trend], index) => ({
    id: `ref-${branchId}-${index + 1}`,
    branchId,
    name,
    type,
    area,
    referrals,
    admitted,
    revenuePaise: lakh(revenueLakh),
    trend,
  })),
);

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
type DriftSeed = InBranch<DriftRisk> & { noteDaysAgo?: number };

export const DRIFT_RISKS: DriftSeed[] = [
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

/** Lower risks, so a branch's list is not empty. OTHER_REFERRERS already counts them. */
export const LOCAL_DRIFT_RISKS: DriftSeed[] = [
  {
    id: 'drift-rekha',
    branchId: 'kukatpally',
    name: 'Dr. B. Rekha',
    area: 'Moosapet',
    note: 'Used to send 3 a month. None in 40 days.',
    riskPct: 58,
  },
  {
    id: 'drift-sneha',
    branchId: 'kukatpally',
    name: 'Sneha Diagnostics',
    area: 'Balanagar',
    note: 'Referrals down by half in 2 months.',
    riskPct: 52,
  },
  {
    id: 'drift-vinod',
    branchId: 'kondapur',
    name: 'Dr. J. Vinod',
    area: 'Madhapur',
    note: 'Asked twice for discharge notes. No reply yet.',
    riskPct: 55,
  },
  {
    id: 'drift-sudha',
    branchId: 'sri-sri-prema',
    name: 'Dr. E. Sudha',
    area: 'Lingampally',
    note: 'Used to send 2 a month. None in 45 days.',
    riskPct: 57,
  },
  {
    id: 'drift-prasad',
    branchId: 'kadapa',
    name: 'Dr. Y. Prasad',
    area: 'Pulivendula',
    note: 'Complained about a long ER wait on',
    noteDaysAgo: 12,
    riskPct: 59,
  },
  {
    id: 'drift-farooq',
    branchId: 'kadapa',
    name: 'Dr. H. Farooq',
    area: 'Rajampet',
    note: 'Used to send 3 a month. None in 35 days.',
    riskPct: 54,
  },
  {
    id: 'drift-jyothi',
    branchId: 'proddutur',
    name: 'Jyothi Clinic',
    area: 'Jammalamadugu',
    note: 'Started sending lab tests elsewhere.',
    riskPct: 53,
  },
];

/** Last 8 weeks. W8 is the 7 days up to today. */
export const WEEKLY_REFERRALS = [93, 107, 90, 121, 133, 115, 146, 163];
/** The day before W8 starts. Together they are the last 8 days. */
export const REFERRALS_BEFORE_W8 = 23;

const VISIT_STOPS = [
  { time: '10:00', referrerId: 'drift-naresh', task: "take his 3 patients' discharge notes" },
  { time: '11:30', referrerId: 'drift-balaji', task: 'apologise, show new 3-hour discharge' },
  { time: '2:30', referrerId: 'ref-srinivas', task: 'thank-you, share cardiac camp dates' },
  { time: '4:00', referrerId: 'ref-lakshmi', task: 'new direct-admission line' },
];

export function seedVisitPlan(openedAt: Date): VisitPlan {
  const visits = VISIT_STOPS.map(({ time, referrerId, task }) => {
    const referrer = [...TOP_REFERRERS, ...DRIFT_RISKS].find(({ id }) => id === referrerId);
    if (!referrer) throw new Error(`The visit plan names an unknown referrer: ${referrerId}`);
    return { branchId: referrer.branchId, stop: { time, text: `${referrer.name}: ${task}` } };
  });
  return {
    id: 'visit-ravi',
    branchIds: [...new Set(visits.map(({ branchId }) => branchId))],
    status: 'ready',
    eyebrow: `AI visit plan · Ravi · ${formatWeekdayLong(addDays(openedAt, 1))}`,
    title: `${visits.length} visits, 23 km, best order to save time.`,
    stops: visits.map(({ stop }) => stop),
    confidencePct: 84,
    sendLabel: "Send to Ravi's phone",
  };
}
