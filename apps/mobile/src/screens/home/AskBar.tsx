import { colors } from '@hospimind/tokens';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Mic from 'lucide-react-native/icons/mic';
import Sparkle from 'lucide-react-native/icons/sparkle';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { strings } from '../../strings';

/** Looks like a text box, but only opens the Ask AI tab, where the typing happens. */
export function AskBar() {
  const openAsk = () => router.push('/ask');
  return (
    <View className="flex-row items-center rounded-pill border border-line-strong bg-surface-card pr-2">
      <Pressable
        onPress={openAsk}
        accessibilityRole="button"
        className="min-h-12 flex-1 flex-row items-center gap-3 pl-4 active:opacity-70"
      >
        <Sparkle size={16} color={colors.orange[400]} fill={colors.orange[400]} />
        <Text className="font-sans text-sm text-ink-secondary">{strings.home.ask}</Text>
      </Pressable>
      <Pressable
        onPress={openAsk}
        accessibilityRole="button"
        accessibilityLabel={strings.home.askByVoice}
        hitSlop={6}
        className="h-9 w-9 items-center justify-center overflow-hidden rounded-pill active:opacity-70"
      >
        <LinearGradient colors={[colors.orange[400], colors.orange[500]]} style={StyleSheet.absoluteFill} />
        {/* In a box of its own, so the browser preview also draws it above the gradient. */}
        <View>
          <Mic size={18} color={colors.text.inverse} />
        </View>
      </Pressable>
    </View>
  );
}
