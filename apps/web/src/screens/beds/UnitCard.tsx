import type { Bed, BedUnit } from '@hospimind/contracts';
import { formatCount, formatPercent } from '@hospimind/domain';
import { BedTile, Card, SectionHeader } from '@hospimind/ui-web';
import { strings } from '../../strings';

export function UnitCard({ unit: { name, occupied, capacity, critical, beds } }: { unit: BedUnit }) {
  const counts = [
    strings.beds.unitCount(formatCount(occupied), formatCount(capacity)),
    critical > 0 && strings.beds.unitCritical(formatCount(critical)),
  ];
  return (
    <Card aria-label={name}>
      <SectionHeader title={name} aside={counts.filter(Boolean).join(' · ')} />
      <ul className="mt-3 grid grid-cols-6 gap-1.5 md:grid-cols-12 min-[88rem]:gap-2">
        {beds.map((bed) => (
          <li key={bed.id}>
            <BedOnBoard bed={bed} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function BedOnBoard({ bed: { label, status, dischargeProbabilityPct } }: { bed: Bed }) {
  const chance = dischargeProbabilityPct == null ? undefined : formatPercent(dischargeProbabilityPct);
  return (
    <BedTile
      label={label}
      status={status}
      caption={strings.beds.shortStatus[status]}
      chance={chance}
      description={[label, strings.beds.status[status], chance && strings.beds.chance(chance)]
        .filter(Boolean)
        .join(', ')}
    />
  );
}
