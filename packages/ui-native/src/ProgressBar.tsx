import { View } from 'react-native';

const TONES = { good: 'bg-teal-400', caution: 'bg-yellow-400', warning: 'bg-orange-400' } as const;

/** A bar from 0 to 100. Always show the number as text beside it. */
export function ProgressBar({ pct, tone }: { pct: number; tone: keyof typeof TONES }) {
  const width = Math.min(100, Math.max(0, pct));
  return (
    <View className="h-1.5 overflow-hidden rounded-pill bg-line-strong">
      <View className={`h-full rounded-pill ${TONES[tone]}`} style={{ width: `${width}%` }} />
    </View>
  );
}
