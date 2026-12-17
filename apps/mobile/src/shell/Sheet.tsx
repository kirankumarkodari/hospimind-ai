import { colors } from '@hospimind/tokens';
import { SectionHeader } from '@hospimind/ui-native';
import { router } from 'expo-router';
import X from 'lucide-react-native/icons/x';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { strings } from '../strings';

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
        <Pressable
          onPress={closeSheet}
          accessibilityRole="button"
          accessibilityLabel={strings.close}
          className="h-11 w-11 items-center justify-center rounded-pill bg-surface-cardHover active:opacity-70"
        >
          <X size={20} color={colors.text.primary} />
        </Pressable>
      </View>
      {children}
    </ScrollView>
  );
}

/** Goes back to the screen under the sheet, or to Home when a link opened the sheet directly. */
export function closeSheet(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
