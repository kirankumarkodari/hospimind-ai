import { checkPolicy, type ApprovalFacts } from '@hospimind/domain';
import type { ApprovalStatus, ApprovalType, Verdict } from '@hospimind/contracts';
import { rupees } from '../money';
import type { BranchId } from './branches';

export interface ApprovalState {
  id: string;
  type: ApprovalType;
  title: string;
  subtitle: string;
  branchId: BranchId | null;
  amountPaise: number | null;
  verdict: Verdict;
  scorePct: number;
  reason: string;
  passesPolicy: boolean;
  flagged: boolean;
  needsOwner: boolean;
  status: ApprovalStatus;
  decidedAt: string | null;
}

interface Draft {
  title: string;
  subtitle: string;
  /** null = the whole group */
  branchId: BranchId | null;
  amountPaise?: number;
  verdict?: Verdict;
  scorePct: number;
  reason: string;
  facts: ApprovalFacts;
}

/** The rows drawn in the designs, in design order. */
const DESIGNED: Draft[] = [
  {
    title: 'K. Divya · Staff nurse, Kukatpally',
    subtitle: '2 days · 14–15 Dec',
    branchId: 'kukatpally',
    scorePct: 96,
    reason: 'Roster covered by J. Kavya',
    facts: { type: 'leave', rosterCovered: true, seniorStaff: false },
  },
  {
    title: 'Knee package · 8% on ₹40,000',
    subtitle: 'Ortho · Kukatpally',
    branchId: 'kukatpally',
    amountPaise: rupees(3200),
    scorePct: 94,
    reason: 'Within 10% limit, normal for this package',
    facts: { type: 'discount', discountPct: 8 },
  },
  {
    title: 'Syringe pumps ×4 · Kadapa ICU',
    subtitle: 'Biomedical · 3 quotes · Dr. Reddy',
    branchId: 'kadapa',
    amountPaise: rupees(180_000),
    scorePct: 91,
    reason: 'Lowest quote, price 4% under last order',
    facts: { type: 'purchase', amountPaise: rupees(180_000), quotes: 3, priceChangePct: -4 },
  },
  {
    title: 'ICU-1 nurses · 6 people',
    subtitle: 'Kukatpally',
    branchId: 'kukatpally',
    amountPaise: rupees(21_600),
    verdict: 'approve_then_fix',
    scorePct: 72,
    reason: '18 h over cap, 3rd month in a row',
    facts: { type: 'overtime', hoursOverCap: 18, monthsOverCap: 3, groupWide: false },
  },
  {
    title: 'Cardiac package · 15%',
    subtitle: 'Cardiology · Nizampet',
    branchId: 'nizampet',
    amountPaise: rupees(27_000),
    verdict: 'your_call',
    scorePct: 55,
    reason: 'Above 10% limit. Patient is a staff parent. Past 3 similar: you approved 2',
    facts: { type: 'discount', discountPct: 15 },
  },
  {
    title: 'Laundry chemicals · quarterly',
    subtitle: 'Housekeeping · all',
    branchId: null,
    amountPaise: rupees(240_000),
    verdict: 'hold',
    scorePct: 18,
    reason: 'Only 1 quote. Price 18% above last order',
    facts: { type: 'purchase', amountPaise: rupees(240_000), quotes: 1, priceChangePct: 18 },
  },
  {
    title: 'Cancelled MRI · Kondapur',
    subtitle: 'Radiology',
    branchId: 'kondapur',
    amountPaise: rupees(6500),
    scorePct: 97,
    reason: 'Scan not done, verified in RIS',
    facts: { type: 'refund', amountPaise: rupees(6500), verified: true },
  },
];

type Common = [
  title: string,
  subtitle: string,
  branchId: BranchId,
  rupees: number,
  scorePct: number,
  reason: string,
];

const purchase = (row: Common, quotes: number, priceChangePct: number): Draft => {
  const amountPaise = rupees(row[3]);
  return { ...common(row), facts: { type: 'purchase', amountPaise, quotes, priceChangePct } };
};
const discount = (row: Common, discountPct: number): Draft => ({
  ...common(row),
  facts: { type: 'discount', discountPct },
});
const refund = (row: Common): Draft => ({
  ...common(row),
  facts: { type: 'refund', amountPaise: rupees(row[3]), verified: true },
});
const overtime = (row: Common, hoursOverCap = 0): Draft => ({
  ...common(row),
  facts: { type: 'overtime', hoursOverCap, monthsOverCap: hoursOverCap > 0 ? 1 : 0, groupWide: false },
});

function common([title, subtitle, branchId, amount, scorePct, reason]: Common): Omit<Draft, 'facts'> {
  return { title, subtitle, branchId, amountPaise: rupees(amount), scorePct, reason };
}

const leave = (
  person: string,
  branchId: BranchId,
  dates: string,
  coveredBy: string | null,
  scorePct: number,
  seniorStaff = false,
): Draft => ({
  title: person,
  subtitle: dates,
  branchId,
  scorePct,
  reason: coveredBy ? `Roster covered by ${coveredBy}` : 'Nobody on the roster to cover yet',
  facts: { type: 'leave', rosterCovered: coveredBy !== null, seniorStaff },
});

/** The rest of the queue. Policy results are worked out from the facts, never typed in. */
const GENERATED: Draft[] = [
  {
    ...purchase(
      [
        'Ultrasound probe · Kondapur',
        'Radiology · 3 quotes',
        'kondapur',
        365_000,
        34,
        'Price 9% above last order',
      ],
      3,
      9,
    ),
    verdict: 'hold',
  },
  {
    ...purchase(
      [
        'Patient monitors ×2 · Proddutur',
        'Biomedical · 2 quotes',
        'proddutur',
        142_000,
        41,
        'One more quote needed',
      ],
      2,
      0,
    ),
    verdict: 'hold',
  },
  purchase(
    [
      'IV cannulas · monthly',
      'Pharmacy store · Nizampet',
      'nizampet',
      62_000,
      95,
      'Same price as last month',
    ],
    3,
    0,
  ),
  purchase(
    ['Wheelchairs ×6', 'Ward stores · Kukatpally', 'kukatpally', 48_000, 92, 'Lowest of 3 quotes'],
    3,
    0,
  ),
  purchase(
    [
      'Printer toner · quarterly',
      'Admin · Kondapur',
      'kondapur',
      18_500,
      93,
      'Usual vendor, price unchanged',
    ],
    1,
    0,
  ),
  purchase(
    [
      'Physio bands and weights',
      'Rehab · Sri Sri Prema',
      'sri-sri-prema',
      22_400,
      90,
      'Price 2% under last order',
    ],
    2,
    -2,
  ),
  purchase(
    ['Autoclave service contract', 'CSSD · Kadapa', 'kadapa', 85_000, 89, "Renewal at last year's rate"],
    1,
    0,
  ),

  discount(
    [
      'Maternity package · 12%',
      'Obstetrics · Kadapa',
      'kadapa',
      7800,
      58,
      'Above 10% limit. Second delivery with us',
    ],
    12,
  ),
  discount(
    [
      'Cataract package · 5%',
      'Ophthalmology · Kondapur',
      'kondapur',
      1400,
      95,
      'Within 10% limit, normal for this package',
    ],
    5,
  ),
  discount(
    [
      'Family health check · 10%',
      'Preventive · Nizampet',
      'nizampet',
      1900,
      91,
      'At the 10% limit, usual family offer',
    ],
    10,
  ),
  discount(
    [
      'Physio sessions · 7%',
      'Rehab · Sri Sri Prema',
      'sri-sri-prema',
      1050,
      93,
      'Within 10% limit, long-stay patient',
    ],
    7,
  ),

  refund([
    'Surgery advance · postponed',
    'General surgery · Nizampet',
    'nizampet',
    22_000,
    93,
    'Surgery moved to January, advance verified',
  ]),
  refund([
    'Double card payment',
    'Billing · Kukatpally',
    'kukatpally',
    12_500,
    98,
    'Paid twice, matched with the bank record',
  ]),

  {
    title: 'Central pharmacy · festival cover',
    subtitle: 'Pharmacy · all',
    branchId: null,
    amountPaise: rupees(15_500),
    scorePct: 90,
    reason: 'Within cap, planned in advance',
    facts: { type: 'overtime', hoursOverCap: 0, monthsOverCap: 0, groupWide: true },
  },
  overtime(['ER nurses · 3 people', 'Nizampet', 'nizampet', 9600, 66, '6 h over cap this month'], 6),
  overtime(['Lab technicians · 2 people', 'Kadapa', 'kadapa', 5400, 68, '4 h over cap this month'], 4),
  overtime(['Ward boys · 4 people', 'Kondapur', 'kondapur', 6200, 64, '5 h over cap this month'], 5),
  overtime([
    'OT nurses · 2 people',
    'Kukatpally',
    'kukatpally',
    7200,
    94,
    'Within cap, late surgery on 5 Dec',
  ]),
  overtime(['Radiology technician', 'Kondapur', 'kondapur', 2800, 95, 'Within cap, covered a colleague']),
  overtime([
    'Dialysis nurses · 2 people',
    'Kadapa',
    'kadapa',
    5600,
    92,
    'Within cap, extra session on 6 Dec',
  ]),
  overtime(['Security · 3 people', 'Proddutur', 'proddutur', 4100, 93, 'Within cap, night cover']),
  overtime([
    'Ambulance drivers · 2 people',
    'Nizampet',
    'nizampet',
    3900,
    91,
    'Within cap, two long transfers',
  ]),
  overtime([
    'Rehab aides · 2 people',
    'Sri Sri Prema',
    'sri-sri-prema',
    2600,
    94,
    'Within cap, weekend sessions',
  ]),

  // Senior staff: goes to the owner
  leave('Dr. P. Suresh · Branch head, Kadapa', 'kadapa', '3 days · 21–23 Dec', 'Dr. N. Latha', 92, true),
  leave('Dr. V. Meena · Head of ICU, Nizampet', 'nizampet', '2 days · 18–19 Dec', 'Dr. A. Kiran', 90, true),
  leave('R. Sujatha · Nursing head, Kukatpally', 'kukatpally', '1 day · 16 Dec', 'M. Prasanna', 95, true),
  leave(
    'Dr. T. Harish · Chief surgeon, Kondapur',
    'kondapur',
    '4 days · 26–29 Dec',
    'Dr. S. Bharath',
    88,
    true,
  ),
  leave(
    'B. Narendra · Finance head, Sri Sri Prema',
    'sri-sri-prema',
    '2 days · 17–18 Dec',
    'L. Swathi',
    93,
    true,
  ),

  // Roster covered
  leave('M. Swapna · Staff nurse, Nizampet', 'nizampet', '1 day · 12 Dec', 'D. Anusha', 96),
  leave('G. Rajesh · GDA, Nizampet', 'nizampet', '2 days · 15–16 Dec', 'K. Mahesh', 93),
  leave('T. Lavanya · Lab technician, Kondapur', 'kondapur', '1 day · 11 Dec', 'P. Naveen', 95),
  leave('Ch. Srikanth · Pharmacist, Kondapur', 'kondapur', '3 days · 19–21 Dec', 'V. Pavani', 90),
  leave(
    'N. Bhavani · Physiotherapist, Sri Sri Prema',
    'sri-sri-prema',
    '2 days · 14–15 Dec',
    'S. Kalyan',
    94,
  ),
  leave('Y. Ravi Teja · Ward boy, Kadapa', 'kadapa', '1 day · 13 Dec', 'B. Ramu', 92),
  leave('S. Mounika · Staff nurse, Kadapa', 'kadapa', '2 days · 17–18 Dec', 'G. Sirisha', 94),
  leave('P. Venkatesh · Security, Proddutur', 'proddutur', '1 day · 10 Dec', 'A. Shankar', 97),
  leave('D. Aruna · Housekeeping, Proddutur', 'proddutur', '2 days · 12–13 Dec', 'R. Padma', 93),
  leave('K. Harika · Front office, Kukatpally', 'kukatpally', '1 day · 11 Dec', 'N. Sravani', 96),
  leave('L. Praveen · OT technician, Kukatpally', 'kukatpally', '2 days · 20–21 Dec', 'J. Vamsi', 91),

  // Not covered yet
  leave('A. Roja · Staff nurse, Kukatpally', 'kukatpally', '3 days · 10–12 Dec', null, 42),
  leave('M. Yadagiri · GDA, Kukatpally', 'kukatpally', '2 days · 9–10 Dec', null, 44),
  leave('V. Sandhya · ICU nurse, Nizampet', 'nizampet', '2 days · 9–10 Dec', null, 35),
  leave('E. Karthik · ER technician, Kadapa', 'kadapa', '1 day · 10 Dec', null, 48),
  leave('P. Deepika · Staff nurse, Kondapur', 'kondapur', '4 days · 22–25 Dec', null, 46),
  leave('T. Nagesh · Driver, Proddutur', 'proddutur', '2 days · 14–15 Dec', null, 49),
];

export function seedApprovals(): ApprovalState[] {
  return [...DESIGNED, ...GENERATED].map(({ facts, amountPaise, verdict, ...rest }, index) => {
    const policy = checkPolicy(facts);
    return {
      ...rest,
      ...policy,
      id: `AP-${2052 - index}`,
      type: facts.type,
      amountPaise: amountPaise ?? null,
      verdict: verdict ?? (policy.passesPolicy ? 'approve' : 'your_call'),
      status: 'pending',
      decidedAt: null,
    };
  });
}

/** Average time from request to decision, last 8 weeks. The last value is this week. */
export const DECISION_TIME_MINUTES = [420, 360, 310, 270, 235, 215, 205, 200];

export const APPROVAL_RULES = [
  { id: 'discount-limit', text: 'Discounts above 10% go to the owner' },
  { id: 'three-quotes', text: 'Purchases above ₹1 lakh need three quotes' },
  { id: 'leave-cover', text: 'Leave only when the roster is covered' },
  { id: 'people-decide', text: 'AI suggests, people decide. Every action is in the audit log.' },
];
