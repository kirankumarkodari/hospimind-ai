import type { AttentionItem, RosterSuggestion } from '@hospimind/contracts';
import type { BranchId } from './branches';

// Attendance data is read from the hospital's own system. Nothing in the app may change it.

/** Morning shift, all branches. Split across branches by bed count. */
export const ATTENDANCE = [
  { category: 'Doctors', present: 212, rostered: 220 },
  { category: 'Nurses', present: 418, rostered: 436 },
  { category: 'Housekeeping', present: 176, rostered: 190 },
  { category: 'Ward boys / GDA', present: 121, rostered: 128 },
  { category: 'Security', present: 84, rostered: 88 },
  { category: 'Lab & radiology', present: 61, rostered: 64 },
  { category: 'Pharmacy', present: 72, rostered: 74 },
  { category: 'Admin, laundry, drivers', present: 99, rostered: 126 },
];
export const LATE_TODAY = 38;
export const ON_LEAVE = 52;
export const LEAVE_REQUESTS_PENDING = 23;

export const SHIFTS = [
  { id: 'today-eve', label: 'Today eve' },
  { id: 'tonight', label: 'Tonight' },
  { id: 'tomorrow-am', label: 'Tomorrow AM' },
];

export interface StaffingRow {
  unit: string;
  /** One number per shift: below 0 = short, above 0 = extra. */
  deltas: [number, number, number];
  /** Who is missing when the unit is short. */
  shortOf: 'nurse' | 'GDA' | 'tech';
}

const steady = (unit: string): StaffingRow => ({ unit, deltas: [0, 0, 0], shortOf: 'nurse' });

export const STAFFING: Record<BranchId, StaffingRow[]> = {
  kukatpally: [
    { unit: 'ICU-1', deltas: [-1, -3, 0], shortOf: 'nurse' },
    { unit: 'Ward 2A', deltas: [0, 0, -2], shortOf: 'GDA' },
    steady('Ward 3B'),
    { unit: 'ER', deltas: [0, -1, 0], shortOf: 'tech' },
    { ...steady('OT'), deltas: [0, 0, 1] },
    { ...steady('OP'), deltas: [2, 0, 0] },
  ],
  nizampet: ['ICU-1', 'Ward 2A', 'Ward 3A', 'ER', 'OT', 'OP'].map(steady),
  // The two spare ICU nurses are the float pool used by the Kukatpally roster fix.
  kondapur: [
    { ...steady('ICU-1'), deltas: [0, 2, 0] },
    ...['Ward 2A', 'Ward 2B', 'ER', 'OT', 'OP'].map(steady),
  ],
  'sri-sri-prema': ['Rehab', 'Ward 1A', 'Ward 1B', 'OP'].map(steady),
  kadapa: ['ICU-1', 'Ward 2A', 'Ward 2B', 'ER', 'Cath lab', 'OP'].map(steady),
  proddutur: ['ICU-1', 'Ward 1A', 'Ward 1B', 'ER', 'OP'].map(steady),
};

export type RosterFixState = RosterSuggestion & { branchId: BranchId };

export function seedRosterFixes(): RosterFixState[] {
  return [
    {
      id: 'roster-kukatpally-icu',
      branchId: 'kukatpally',
      status: 'ready',
      title: "Cover tonight's ICU gap without agency nurses.",
      steps: [
        '2 float nurses from Kondapur (ICU trained) → ICU-1',
        'Move 1 ICU-trained nurse from Ward 3B (fully staffed tonight)',
        'Ask agency for 1 GDA only',
      ],
      why: 'Saves about ₹9,600 tonight vs 3 agency nurses. Nurse-to-patient ratio stays 1:2 in ICU.',
      confidencePct: 90,
      sendToLabel: 'Send to nursing head',
    },
  ];
}

/** Facts only. Never guess why a person is late or absent. */
export const ATTENTION: (AttentionItem & { branchId: BranchId })[] = [
  {
    id: 'att-ramesh',
    branchId: 'kukatpally',
    name: 'S. Ramesh',
    context: 'GDA, Kukatpally',
    note: '3 absences in 5 weeks, all on Mondays.',
    severity: 'watch',
  },
  {
    id: 'att-anitha',
    branchId: 'nizampet',
    name: 'P. Anitha',
    context: 'Staff nurse, Nizampet',
    note: 'Late 2 days after night shifts. Roster gives only 9 h rest.',
    severity: 'info',
  },
  {
    id: 'att-cleanpro',
    branchId: 'kadapa',
    name: 'CleanPro Services',
    context: 'Agency, Kadapa',
    note: 'Sent 11 of 15 at Kadapa. Shortfall worth ₹40,500. Check it against their bill.',
    severity: 'info',
  },
];
