import { useGetNotifications } from '@hospimind/contracts';
import { brand, colors } from '@hospimind/tokens';
import { StatusDot } from '@hospimind/ui-native';
import { router } from 'expo-router';
import Bell from 'lucide-react-native/icons/bell';
import { Pressable, Text, View } from 'react-native';
import { isMock } from '../../apiMode';
import { Logo } from '../../shell/Logo';
import { strings } from '../../strings';

export function HomeHeader() {
  const { data } = useGetNotifications();
  const unread = data?.unreadCount ?? 0;
  return (
    <View className="flex-row items-center gap-2.5 px-1">
      <Logo />
      <Text className="font-display text-md text-ink-primary">
        {brand.name} <Text className="text-orange-400">{brand.suffix}</Text>
      </Text>
      <View className="flex-1 items-start">
        {isMock && (
          <Text className="rounded-pill border border-line-strong bg-surface-inset px-2 py-0.5 font-sans text-xs text-ink-secondary">
            {strings.illustrativeData}
          </Text>
        )}
      </View>
      <Pressable
        onPress={() => router.push('/notifications')}
        accessibilityRole="button"
        accessibilityLabel={unread > 0 ? strings.notifications.unread(unread) : strings.notifications.title}
        className="h-11 w-11 items-center justify-center rounded-pill border border-line-strong bg-surface-cardHover active:opacity-70"
      >
        <Bell size={20} color={colors.text.primary} />
        {unread > 0 && <StatusDot tone="warning" className="absolute right-2.5 top-2.5" />}
      </Pressable>
    </View>
  );
}
