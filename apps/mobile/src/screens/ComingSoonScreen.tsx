import { Text, View } from 'react-native';
import { strings } from '../strings';

/** Stands in for a tab that is not built yet. */
export function ComingSoonScreen({ title }: { title: string }) {
  return (
    <View className="flex-1 items-center justify-center bg-surface-base p-6">
      <Text accessibilityRole="header" className="font-display text-xl text-ink-primary">
        {title}
      </Text>
      <Text className="mt-2 font-sans text-sm text-ink-secondary">{strings.comingSoon}</Text>
    </View>
  );
}
