import type { RiskLevel } from '@hospimind/contracts';
import { addDays, formatWeekdayLong } from '@hospimind/domain';
import { lakh } from '../money';
import { icuFullAt, icuFullLabel, inHours } from '../story';

export const BRANCH_IDS = [
  'nizampet',
  'kukatpally',
  'kondapur',
  'sri-sri-prema',
  'kadapa',
  'proddutur',
] as const;
export type BranchId = (typeof BRANCH_IDS)[number];

export interface IcuOutlook {
  /** Expected beds in use now, +4h … +24h. The first value is today's count. */
  next24h: number[];
  note: string;
  /** Extra ICU beds needed in the next 24 hours. */
  demand24h: number;
  /** Expected beds in use tomorrow at 2 PM (can be a fraction, as it is an average). */
  tomorrow2pm: number;
  /** Every bed is expected to be in use from this time. */
  fullAt?: Date;
}

/** Facts about a branch. Bed counts live on the beds themselves. */
export interface BranchState {
  id: BranchId;
  name: string;
  city: string;
  isPilot: boolean;
  newCritical: number;
  /** null = no emergency room */
  erWaiting: number | null;
  revenueTodayPaise: number;
  revenueTargetPaise: number;
  claimsOver30DaysPaise: number;
  risk: RiskLevel;
  mainReason: string;
  bedTurnaroundMinutes: number;
  icu: IcuOutlook | null;
}

export function seedBranches(openedAt: Date): BranchState[] {
  return [
    {
      id: 'nizampet',
      name: 'Nizampet',
      city: 'Hyderabad',
      isPilot: false,
      newCritical: 1,
      erWaiting: 6,
      revenueTodayPaise: lakh(14.2),
      revenueTargetPaise: lakh(15.6),
      claimsOver30DaysPaise: lakh(46),
      risk: 'high',
      mainReason: `ICU fills by ${icuFullLabel(openedAt)}`,
      bedTurnaroundMinutes: 44,
      icu: {
        next24h: [11, 11, 11, 11, 11, 11, 11],
        note: `Last ICU bed goes by ${icuFullLabel(openedAt)}.`,
        demand24h: 2,
        tomorrow2pm: 12,
        fullAt: icuFullAt(openedAt),
      },
    },
    {
      id: 'kukatpally',
      name: 'Kukatpally',
      city: 'Hyderabad',
      isPilot: true,
      newCritical: 1,
      erWaiting: 9,
      revenueTodayPaise: lakh(18.4),
      revenueTargetPaise: lakh(19.4),
      claimsOver30DaysPaise: lakh(52),
      risk: 'medium',
      mainReason: 'Night shift 3 nurses short',
      bedTurnaroundMinutes: 38,
      icu: {
        next24h: [10, 10, 10, 11, 11, 11, 11],
        note: `ICU tight from about ${inHours(openedAt, 10.5)}.`,
        demand24h: 3,
        tomorrow2pm: 11,
      },
    },
    {
      id: 'kondapur',
      name: 'Kondapur',
      city: 'Hyderabad',
      isPilot: false,
      newCritical: 0,
      erWaiting: 4,
      revenueTodayPaise: lakh(11.6),
      revenueTargetPaise: lakh(12.7),
      claimsOver30DaysPaise: lakh(31),
      risk: 'low',
      mainReason: 'Can take 4 ICU transfers',
      bedTurnaroundMinutes: 41,
      icu: { next24h: [6, 6, 7, 6, 6, 6, 6], note: 'ICU has room all day.', demand24h: 1, tomorrow2pm: 6 },
    },
    {
      id: 'sri-sri-prema',
      name: 'Sri Sri Prema',
      city: 'Hyderabad',
      isPilot: false,
      newCritical: 0,
      erWaiting: null,
      revenueTodayPaise: lakh(4.9),
      revenueTargetPaise: lakh(5.9),
      claimsOver30DaysPaise: lakh(14),
      risk: 'low',
      mainReason: 'Rehab beds 9 free',
      bedTurnaroundMinutes: 52,
      icu: null,
    },
    {
      id: 'kadapa',
      name: 'Kadapa',
      city: 'Kadapa',
      isPilot: false,
      newCritical: 0,
      erWaiting: 7,
      revenueTodayPaise: lakh(8.3),
      revenueTargetPaise: lakh(9.4),
      claimsOver30DaysPaise: lakh(27),
      risk: 'high',
      mainReason: 'Cath lab backlog 35 min',
      bedTurnaroundMinutes: 47,
      icu: {
        next24h: [7, 7, 7, 7, 7, 7, 7],
        note: `One ICU bed left. Likely to fill on ${formatWeekdayLong(addDays(openedAt, 2))}.`,
        demand24h: 1,
        tomorrow2pm: 7.68,
      },
    },
    {
      id: 'proddutur',
      name: 'Proddutur',
      city: 'Proddutur',
      isPilot: false,
      newCritical: 0,
      erWaiting: 3,
      revenueTodayPaise: lakh(5.1),
      revenueTargetPaise: lakh(5.7),
      claimsOver30DaysPaise: lakh(20),
      risk: 'low',
      mainReason: 'Normal',
      bedTurnaroundMinutes: 43,
      icu: { next24h: [6, 6, 6, 6, 6, 6, 6], note: 'ICU steady.', demand24h: 0, tomorrow2pm: 6 },
    },
  ];
}

/** Group beds in use, next 7 days. The first day is replaced by the live count. */
export const BED_FORECAST = {
  values: [583, 605, 598, 590, 596, 600, 594],
  range: 12,
  note: "Built from 3 years of admissions, today's OP bookings, planned surgeries and the dengue season trend.",
} as const;
