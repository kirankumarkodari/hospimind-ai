import type { Tone } from '@hospimind/tokens';
import { Text, View } from 'react-native';
import { Card } from './Card';
import { DisplayNumber } from './DisplayNumber';
import { Sparkline } from './Sparkline';

export interface StatTileProps {
  label: string;
  /** Already formatted, e.g. "583/720". */
  value: string;
  caption: string;
  trend?: readonly number[];
  tone?: Tone;
  onPress?: () => void;
  /** Read out by screen readers: what a tap does. */
  hint?: string;
}

const SIZE = 'min-h-24 flex-1';

export function StatTile({ label, value, caption, trend, tone = 'default', onPress, hint }: StatTileProps) {
  const alert = tone === 'warning';
  return (
    <Card padding="tile" variant={alert ? 'warning' : 'plain'} className={SIZE} onPress={onPress} hint={hint}>
      <Text
        numberOfLines={1}
        className={`font-medium text-xs uppercase tracking-eyebrow ${alert ? 'text-orange-300' : 'text-ink-secondary'}`}
      >
        {label}
      </Text>
      <View className="mt-1 flex-row items-center justify-between gap-1">
        <DisplayNumber className={`text-xl ${alert ? 'text-orange-300' : 'text-ink-primary'}`}>
          {value}
        </DisplayNumber>
        {trend && <Sparkline values={trend} tone={alert ? 'warning' : 'good'} />}
      </View>
      <Text className={`mt-1 font-sans text-xs ${tone === 'good' ? 'text-teal-300' : 'text-ink-secondary'}`}>
        {caption}
      </Text>
    </Card>
  );
}

/** Same size as a StatTile, so the screen does not jump when the number arrives. */
export function StatTileSkeleton() {
  return (
    <Card padding="tile" className={SIZE}>
      <View className="h-3 w-20 rounded-sm bg-line-strong" />
      <View className="mt-3 h-5 w-16 rounded-sm bg-line-strong" />
      <View className="mt-3 h-3 w-24 rounded-sm bg-line-strong" />
    </Card>
  );
}
