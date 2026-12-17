import { useGetHomeSummary } from '@hospimind/contracts';
import { formatKpi } from '@hospimind/domain';
import { Text, View } from 'react-native';

export default function Home() {
  const { data, error } = useGetHomeSummary();
  return (
    <View className="flex-1 bg-surface-base p-4">
      <Text className="font-display text-2xl text-orange-300">{error ? String(error) : 'Proof'}</Text>
      {data?.kpis.map((kpi) => (
        <Text key={kpi.id} className="text-ink-primary">
          {formatKpi(kpi, { compact: true })} {kpi.caption}
        </Text>
      ))}
    </View>
  );
}
