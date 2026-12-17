import { colors } from '@hospimind/tokens';
import Sparkle from 'lucide-react-native/icons/sparkle';
import { Text, View } from 'react-native';

/** The small orange line above AI-written content, e.g. "Your AI briefing". */
export function AiEyebrow({ children }: { children: string }) {
  return (
    <View className="flex-row items-center gap-2">
      <Sparkle size={14} color={colors.orange[400]} fill={colors.orange[400]} />
      <Text className="font-semibold text-xs uppercase tracking-wider text-orange-300">{children}</Text>
    </View>
  );
}
