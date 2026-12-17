import { useGetBranchTable, type BranchRow } from '@hospimind/contracts';
import { formatCount, formatLakhCrore, formatPercent, isNearlyFull, percentOf } from '@hospimind/domain';
import { DisplayNumber, ProgressBar } from '@hospimind/ui-native';
import { Text, View } from 'react-native';
import { CardFallback } from '../../shell/CardFallback';
import { Sheet } from '../../shell/Sheet';
import { strings } from '../../strings';

const text = strings.breakdown;

export type BreakdownMetric = keyof typeof text.titles;

export const isBreakdownMetric = (value: string): value is BreakdownMetric => value in text.titles;

interface Line {
  value: string;
  note?: string;
  bar?: { pct: number; tone: 'good' | 'warning' };
}

interface Metric {
  branch: (row: BranchRow, rows: readonly BranchRow[]) => Line;
  /** The last line, which equals the Home tile because it adds up the same branches. */
  group: (rows: readonly BranchRow[]) => Line;
}

const sum = (rows: readonly BranchRow[], read: (row: BranchRow) => number): number =>
  rows.reduce((total, row) => total + read(row), 0);
const revenueOf = (rows: readonly BranchRow[]): number => sum(rows, (row) => row.revenueTodayPaise);
const bedsValue = (occupied: number, total: number): string =>
  text.beds(formatCount(occupied), formatCount(total), formatPercent(percentOf(occupied, total)));

const METRICS: Record<BreakdownMetric, Metric> = {
  beds: {
    branch: ({ occupied = 0, beds, icuFree }) => ({
      value: bedsValue(occupied, beds),
      note: icuFree == null ? text.noIcu : text.icuFree(formatCount(icuFree)),
      bar: { pct: percentOf(occupied, beds), tone: isNearlyFull(occupied, beds) ? 'warning' : 'good' },
    }),
    group: (rows) => {
      const occupied = sum(rows, (row) => row.occupied ?? 0);
      return {
        value: bedsValue(
          occupied,
          sum(rows, (row) => row.beds),
        ),
      };
    },
  },
  critical: {
    branch: ({ critical, erWaiting }) => ({
      value: formatCount(critical),
      note: erWaiting == null ? text.noEr : text.erWaiting(formatCount(erWaiting)),
    }),
    group: (rows) => ({ value: formatCount(sum(rows, (row) => row.critical)) }),
  },
  revenue: {
    branch: ({ revenueTodayPaise }, rows) => {
      const pct = percentOf(revenueTodayPaise, revenueOf(rows));
      return {
        value: formatLakhCrore(revenueTodayPaise),
        note: text.share(formatPercent(pct)),
        bar: { pct, tone: 'good' },
      };
    },
    group: (rows) => ({ value: formatLakhCrore(revenueOf(rows)) }),
  },
};

/** Opens from a Home tile and shows how its number splits by branch. */
export function BranchBreakdownSheet({ metric }: { metric: BreakdownMetric }) {
  const query = useGetBranchTable();
  const rows = query.data;
  const { branch, group } = METRICS[metric];
  return (
    <Sheet title={text.titles[metric]}>
      {rows ? (
        <>
          {rows.map((row) => (
            <BranchLine key={row.branchId} name={row.name} {...branch(row, rows)} />
          ))}
          <BranchLine name={text.group} {...group(rows)} />
        </>
      ) : (
        <CardFallback query={query} className="min-h-80" />
      )}
    </Sheet>
  );
}

function BranchLine({ name, value, note, bar }: Line & { name: string }) {
  return (
    <View accessible className="border-b border-line-subtle py-3">
      <View className="flex-row items-baseline justify-between gap-3">
        <Text className="flex-1 font-semibold text-sm text-ink-primary">{name}</Text>
        <DisplayNumber className="text-sm text-ink-primary">{value}</DisplayNumber>
      </View>
      {note && <Text className="mt-0.5 font-sans text-xs text-ink-secondary">{note}</Text>}
      {bar && (
        <View className="mt-2">
          <ProgressBar {...bar} />
        </View>
      )}
    </View>
  );
}
