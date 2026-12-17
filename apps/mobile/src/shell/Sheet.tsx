import { colors } from '@hospimind/tokens';
import { IconButton, SectionHeader } from '@hospimind/ui-native';
import X from 'lucide-react-native/icons/x';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { strings } from '../strings';
import { goBack } from './goBack';

/** The inside of a panel that slides up. The sliding itself is set in app/_layout.tsx. */
export function Sheet({ title, aside, children }: { title: string; aside?: string; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-surface-raised"
      contentContainerStyle={{ padding: 20, paddingBottom: bottom + 24 }}
    >
      <View className="mb-4 flex-row items-start justify-between gap-3">
        <View className="flex-1 pt-2">
          <SectionHeader title={title} aside={aside} />
        </View>
        <IconButton label={strings.close} onPress={goBack}>
          <X size={20} color={colors.text.primary} />
        </IconButton>
      </View>
      {children}
    </ScrollView>
  );
}
