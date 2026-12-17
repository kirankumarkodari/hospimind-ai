import { colors } from '@hospimind/tokens';
import { IconButton } from '@hospimind/ui-native';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import Sparkle from 'lucide-react-native/icons/sparkle';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { strings } from '../strings';
import { goBack } from './goBack';
import { IllustrativeBadge } from './IllustrativeBadge';

export interface BackHeaderProps {
  title: string;
  subtitle: string;
  /** Puts the orange AI star before the title. */
  ai?: boolean;
}

/** The top of a screen that hides the tab bar, so it needs a back button. */
export function BackHeader({ title, subtitle, ai = false }: BackHeaderProps) {
  const { top } = useSafeAreaInsets();
  return (
    <View
      className="flex-row items-center gap-3 border-b border-line-subtle px-4 pb-3"
      style={{ paddingTop: top + 12 }}
    >
      <IconButton label={strings.back} onPress={goBack}>
        <ChevronLeft size={22} color={colors.text.primary} />
      </IconButton>
      <View className="flex-1">
        <View className="flex-row items-center gap-2">
          {ai && <Sparkle size={16} color={colors.orange[400]} fill={colors.orange[400]} />}
          <Text accessibilityRole="header" className="flex-1 font-display text-lg text-ink-primary">
            {title}
          </Text>
          <IllustrativeBadge />
        </View>
        <Text className="font-sans text-xs text-ink-secondary">{subtitle}</Text>
      </View>
    </View>
  );
}
