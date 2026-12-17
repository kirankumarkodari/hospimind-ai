import { useGetBedBoard, type Bed } from '@hospimind/contracts';
import { formatPercent } from '@hospimind/domain';
import { Text, View } from 'react-native';
import { CardFallback } from '../../shell/CardFallback';
import { Sheet } from '../../shell/Sheet';
import { strings } from '../../strings';

const text = strings.icu;

/** Orange for the patients to watch. The other beds only differ in their words. */
const STATUS_TEXT: Partial<Record<Bed['status'], string>> = {
  critical: 'text-orange-300',
  free: 'text-teal-300',
};

/** Every ICU bed of one branch, as on the web app's bed board. To look at only. */
export function IcuSheet({ branch }: { branch: string }) {
  const query = useGetBedBoard({ branch });
  const units = query.data?.units.filter(({ kind }) => kind === 'icu');
  const occupied = units?.reduce((total, unit) => total + unit.occupied, 0) ?? 0;
  const capacity = units?.reduce((total, unit) => total + unit.capacity, 0) ?? 0;
  return (
    <Sheet title={text.title} aside={query.data && text.total(query.data.branchName, occupied, capacity)}>
      {!units ? (
        <CardFallback query={query} className="min-h-80" />
      ) : units.length === 0 ? (
        <Text className="font-sans text-sm text-ink-secondary">{text.none}</Text>
      ) : (
        units.flatMap(({ beds }) => beds.map((bed) => <BedLine key={bed.id} bed={bed} />))
      )}
    </Sheet>
  );
}

function BedLine({ bed: { label, status, dischargeProbabilityPct, note } }: { bed: Bed }) {
  return (
    <View accessible className="border-b border-line-subtle py-3">
      <View className="flex-row items-baseline justify-between gap-3">
        <Text className="font-semibold text-sm text-ink-primary">{label}</Text>
        <Text className={`font-medium text-sm ${STATUS_TEXT[status] ?? 'text-ink-secondary'}`}>
          {text.status[status]}
        </Text>
      </View>
      {note && <Text className="mt-1 font-sans text-xs text-ink-primary">{note}</Text>}
      {dischargeProbabilityPct != null && (
        <Text className="mt-1 font-sans text-xs text-ink-secondary">
          {text.chance(formatPercent(dischargeProbabilityPct))}
        </Text>
      )}
    </View>
  );
}
