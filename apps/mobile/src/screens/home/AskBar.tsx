import { colors } from '@hospimind/tokens';
import { IconButton } from '@hospimind/ui-native';
import { router } from 'expo-router';
import Mic from 'lucide-react-native/icons/mic';
import Sparkle from 'lucide-react-native/icons/sparkle';
import { Pressable, Text, View } from 'react-native';
import { strings } from '../../strings';
import { useMayAsk } from '../../useCan';

/** Looks like a text box, but only opens the Ask AI tab. The microphone also starts listening there. */
export function AskBar() {
  if (!useMayAsk()) return null;
  return (
    <View className="flex-row items-center rounded-pill border border-line-strong bg-surface-card pr-2">
      <Pressable
        onPress={() => router.push('/ask')}
        accessibilityRole="button"
        className="min-h-12 flex-1 flex-row items-center gap-3 pl-4 active:opacity-70"
      >
        <Sparkle size={16} color={colors.orange[400]} fill={colors.orange[400]} />
        <Text className="font-sans text-sm text-ink-secondary">{strings.home.ask}</Text>
      </Pressable>
      <IconButton
        label={strings.ask.voice.start}
        onPress={() => router.push('/ask?voice=1')}
        variant="urgent"
        size="sm"
      >
        <Mic size={18} color={colors.text.inverse} />
      </IconButton>
    </View>
  );
}
