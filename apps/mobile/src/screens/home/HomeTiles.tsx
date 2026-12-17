import { useGetHomeSummary, type Kpi } from '@hospimind/contracts';
import { formatKpi } from '@hospimind/domain';
import { StatTile, StatTileSkeleton } from '@hospimind/ui-native';
import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

const { tileHint } = strings.home;

/** Where a tap on each tile goes. The keys are the tile ids from GET /home/summary. */
const TILE_LINKS: Record<string, { href: Href; hint: string } | undefined> = {
  beds: { href: '/breakdown/beds', hint: tileHint.breakdown },
  critical: { href: '/breakdown/critical', hint: tileHint.breakdown },
  revenueToday: { href: '/breakdown/revenue', hint: tileHint.breakdown },
  approvals: { href: '/approvals', hint: tileHint.approvals },
};

export function HomeTiles() {
  const query = useGetHomeSummary();
  if (query.isError && !query.data) return <CardFallback query={query} />;

  const [first, second, third, fourth] = query.data?.kpis ?? [];
  // Two plain rows: React Native has no CSS grid.
  return (
    <View className="gap-3">
      <View className="flex-row gap-3">
        <Tile kpi={first} />
        <Tile kpi={second} />
      </View>
      <View className="flex-row gap-3">
        <Tile kpi={third} />
        <Tile kpi={fourth} />
      </View>
    </View>
  );
}

function Tile({ kpi }: { kpi: Kpi | undefined }) {
  if (!kpi) return <StatTileSkeleton />;
  const link = TILE_LINKS[kpi.id];
  return (
    <StatTile
      label={kpi.label}
      value={formatKpi(kpi, { compact: true })}
      caption={kpi.caption}
      trend={kpi.trend}
      tone={kpi.tone}
      onPress={link && (() => router.push(link.href))}
      hint={link?.hint}
    />
  );
}
