import { View } from 'react-native';

const TONES = { good: 'bg-teal-300', caution: 'bg-yellow-400', warning: 'bg-orange-400' } as const;

/** A coloured dot. Colour alone is not enough for everyone, so always put words next to it. */
export function StatusDot({ tone, className = '' }: { tone: keyof typeof TONES; className?: string }) {
  return <View className={`h-2 w-2 rounded-pill ${TONES[tone]} ${className}`} />;
}
