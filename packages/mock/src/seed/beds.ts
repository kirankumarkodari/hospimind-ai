import type { BedStatus, BedUnitKind } from '@hospimind/contracts';
import { createRandom, pickMany, randomInt } from '../random';
import { inHours } from '../story';
import { BRANCH_IDS, type BranchId } from './branches';

export interface BedState {
  id: string;
  branchId: BranchId;
  unitId: string;
  label: string;
  status: BedStatus;
  /** AI chance (%) that the patient goes home today. */
  dischargePct: number | null;
  note?: string;
  /** What a likely discharge is waiting for. */
  blocker?: string;
  /** Short clinical summary, only for the designed discharge rows. */
  summary?: string;
}

export interface UnitState {
  id: string;
  branchId: BranchId;
  name: string;
  kind: BedUnitKind;
}

interface UnitSpec {
  id: string;
  name: string;
  kind: BedUnitKind;
  prefix: string;
  size: number;
}

interface Counts {
  critical: number;
  dischargeDue: number;
  cleaning: number;
  free: number;
}

const ward = (id: string, name: string, size: number, kind: BedUnitKind = 'ward'): UnitSpec => ({
  id,
  name,
  kind,
  size,
  prefix: id.toUpperCase(),
});
const icu = (size: number): UnitSpec => ({
  id: 'icu-1',
  name: 'ICU-1 · Critical care',
  kind: 'icu',
  prefix: 'IC',
  size,
});

const UNITS: Record<BranchId, UnitSpec[]> = {
  kukatpally: [
    icu(12),
    ward('2a', 'Ward 2A · Medical', 24),
    ward('3b', 'Ward 3B · Surgical', 24),
    ward('pr', 'Private rooms', 16, 'private'),
    ward('4a', 'Ward 4A · General', 24),
    ward('4b', 'Ward 4B · Ortho', 24),
    ward('mt', 'Maternity', 16, 'other'),
    ward('dc', 'Day care', 10, 'other'),
  ],
  nizampet: [
    icu(12),
    ward('2a', 'Ward 2A · Medical', 24),
    ward('2b', 'Ward 2B · Cardiac', 24),
    ward('3a', 'Ward 3A · Surgical', 24),
    ward('3b', 'Ward 3B · General', 24),
    ward('pr', 'Private rooms', 24, 'private'),
    ward('mt', 'Maternity', 16, 'other'),
    ward('dc', 'Day care', 12, 'other'),
  ],
  kondapur: [
    icu(10),
    ward('2a', 'Ward 2A · Medical', 24),
    ward('2b', 'Ward 2B · Surgical', 24),
    ward('3a', 'Ward 3A · General', 24),
    ward('pr', 'Private rooms', 20, 'private'),
    ward('dc', 'Day care', 18, 'other'),
  ],
  'sri-sri-prema': [
    ward('rh', 'Rehab', 36),
    ward('1a', 'Ward 1A · General', 24),
    ward('1b', 'Ward 1B · Geriatric', 24),
    ward('pr', 'Private rooms', 26, 'private'),
  ],
  kadapa: [
    icu(8),
    ward('2a', 'Ward 2A · Medical', 24),
    ward('2b', 'Ward 2B · Cardiac', 24),
    ward('3a', 'Ward 3A · Surgical', 24),
    ward('pr', 'Private rooms', 20, 'private'),
  ],
  proddutur: [
    icu(8),
    ward('1a', 'Ward 1A · General', 24),
    ward('1b', 'Ward 1B · Maternity', 24),
    ward('pr', 'Private rooms', 24, 'private'),
  ],
};

/** Counts per unit for generated boards: [critical, discharge due, cleaning, free]. The rest are occupied. */
const GENERATED: Record<Exclude<BranchId, 'kukatpally'>, Record<string, [number, number, number, number]>> = {
  nizampet: {
    'icu-1': [2, 1, 0, 1],
    '2a': [0, 3, 1, 2],
    '2b': [0, 2, 1, 2],
    '3a': [0, 3, 1, 3],
    '3b': [0, 2, 1, 3],
    pr: [0, 2, 1, 4],
    mt: [0, 2, 0, 3],
    dc: [0, 1, 0, 2],
  },
  kondapur: {
    'icu-1': [1, 0, 0, 4],
    '2a': [0, 3, 1, 3],
    '2b': [0, 2, 1, 3],
    '3a': [0, 2, 1, 4],
    pr: [0, 1, 1, 3],
    dc: [0, 2, 0, 4],
  },
  'sri-sri-prema': { rh: [0, 1, 1, 9], '1a': [0, 2, 1, 6], '1b': [0, 1, 0, 7], pr: [0, 1, 1, 7] },
  kadapa: {
    'icu-1': [2, 0, 0, 1],
    '2a': [0, 2, 1, 2],
    '2b': [0, 2, 1, 1],
    '3a': [0, 3, 0, 3],
    pr: [0, 2, 1, 2],
  },
  proddutur: { 'icu-1': [1, 0, 0, 2], '1a': [0, 2, 1, 4], '1b': [0, 2, 1, 3], pr: [0, 1, 1, 4] },
};

/** The Kukatpally wards that are drawn in the design, bed by bed. */
const KUKATPALLY_DESIGNED: Record<string, Partial<BedState>> = {
  'IC-03': { status: 'critical' },
  'IC-05': { status: 'critical' },
  'IC-07': { note: 'Stable 48 h, doctor note says "shift to ward"' },
  'IC-08': {
    status: 'dischargeDue',
    dischargePct: 88,
    summary: 'Post-angioplasty, day 3',
    blocker: 'insurer approval',
  },
  'IC-11': { status: 'free' },
  'IC-12': { status: 'cleaning' },
  '2A-05': {
    status: 'dischargeDue',
    dischargePct: 92,
    summary: 'Dengue, platelets back to normal',
    blocker: 'bill ready',
  },
  '2A-09': { status: 'free' },
  '2A-12': { status: 'cleaning' },
  '2A-17': { status: 'dischargeDue', dischargePct: 74, blocker: 'insurer approval' },
  '2A-22': { status: 'free' },
  '3B-03': { dischargePct: 69, blocker: 'doctor round' },
  '3B-07': { status: 'critical' },
  '3B-11': {
    status: 'dischargeDue',
    dischargePct: 81,
    summary: 'Appendix surgery, day 2',
    blocker: 'doctor round',
  },
  '3B-13': { status: 'free' },
  '3B-18': { status: 'cleaning' },
  '3B-23': { status: 'dischargeDue', blocker: 'pharmacy return' },
  'PR-03': { status: 'free' },
  'PR-05': { status: 'dischargeDue', blocker: 'bill ready' },
  'PR-07': { dischargePct: 77, summary: 'Diabetes control', blocker: 'pharmacy return' },
  'PR-10': { status: 'free' },
  'PR-15': { status: 'cleaning' },
  // Wards that are not drawn: 8 more likely discharges, 4 of them very likely.
  '4A-04': { status: 'dischargeDue', dischargePct: 76, blocker: 'insurer approval' },
  '4A-11': { dischargePct: 67, blocker: 'lab report' },
  '4A-19': { dischargePct: 63, blocker: 'lab report' },
  '4B-06': { status: 'dischargeDue', dischargePct: 75, blocker: 'bill ready' },
  '4B-15': { dischargePct: 64, blocker: 'physio sign-off' },
  'MT-03': { status: 'dischargeDue', dischargePct: 76, blocker: 'bill ready' },
  'MT-09': { dischargePct: 66, blocker: 'scan report' },
  'DC-02': { status: 'dischargeDue', dischargePct: 75, blocker: 'bill ready' },
};
/** Empty beds in the Kukatpally wards that are not drawn: 15 free and 2 cleaning. */
const KUKATPALLY_REST: Record<string, Pick<Counts, 'cleaning' | 'free'>> = {
  '4a': { cleaning: 1, free: 4 },
  '4b': { cleaning: 1, free: 4 },
  mt: { cleaning: 0, free: 4 },
  dc: { cleaning: 0, free: 3 },
};

const BLOCKERS = ['bill ready', 'doctor round', 'insurer approval', 'pharmacy return', 'lab report'] as const;

export function seedBeds(openedAt: Date): { units: UnitState[]; beds: BedState[] } {
  const units: UnitState[] = [];
  const beds: BedState[] = [];
  BRANCH_IDS.forEach((branchId, branchIndex) => {
    const random = createRandom(812 + branchIndex);
    for (const spec of UNITS[branchId]) {
      units.push({ id: spec.id, branchId, name: spec.name, kind: spec.kind });
      const unitBeds = Array.from({ length: spec.size }, (_, i): BedState => {
        const label = `${spec.prefix}-${(i + 1).toString().padStart(2, '0')}`;
        return {
          id: `${branchId}:${label}`,
          branchId,
          unitId: spec.id,
          label,
          status: 'occupied',
          dischargePct: null,
        };
      });

      if (branchId === 'kukatpally') {
        for (const bed of unitBeds) {
          Object.assign(bed, KUKATPALLY_DESIGNED[bed.label]);
          if (bed.label === '3B-11') bed.blocker = `doctor round ${inHours(openedAt, 1.5)}`;
        }
        const rest = KUKATPALLY_REST[spec.id];
        if (rest) {
          const untouched = unitBeds.filter((bed) => !KUKATPALLY_DESIGNED[bed.label]);
          setStatuses(untouched, { critical: 0, dischargeDue: 0, ...rest }, random);
        }
      } else {
        const [critical, dischargeDue, cleaning, free] = GENERATED[branchId][spec.id] ?? [0, 0, 0, 0];
        setStatuses(unitBeds, { critical, dischargeDue, cleaning, free }, random);
      }
      beds.push(...unitBeds);
    }
  });
  return { units, beds };
}

function setStatuses(beds: BedState[], counts: Counts, random: () => number): void {
  const order: (keyof Counts)[] = ['critical', 'dischargeDue', 'cleaning', 'free'];
  const picked = pickMany(
    random,
    beds,
    order.reduce((n, key) => n + counts[key], 0),
  );
  for (const status of order) {
    for (const bed of picked.splice(0, counts[status])) {
      bed.status = status;
      if (status === 'dischargeDue') {
        bed.dischargePct = randomInt(random, 62, 91);
        bed.blocker = BLOCKERS[randomInt(random, 0, BLOCKERS.length - 1)];
      }
    }
  }
}
