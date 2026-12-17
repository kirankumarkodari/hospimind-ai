import { Text, View } from 'react-native';

export interface SectionHeaderProps {
  title: string;
  /** A short line under the title. On web it sits at the far right. */
  aside?: string;
}

export function SectionHeader({ title, aside }: SectionHeaderProps) {
  return (
    <View>
      <Text accessibilityRole="header" className="font-display text-lg text-ink-primary">
        {title}
      </Text>
      {aside && <Text className="mt-0.5 font-sans text-sm text-ink-secondary">{aside}</Text>}
    </View>
  );
}
