import { useGetNotifications, type Notification } from '@hospimind/contracts';
import { formatTime, parseIso } from '@hospimind/domain';
import { colors } from '@hospimind/tokens';
import { StatusDot } from '@hospimind/ui-native';
import { router } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, Text, View } from 'react-native';
import { routeFor } from '../../routeFor';
import { CardFallback } from '../../shell/CardFallback';
import { Sheet } from '../../shell/Sheet';
import { strings } from '../../strings';

/** Opens from the bell on Home. */
export function NotificationsSheet() {
  const query = useGetNotifications();
  return (
    <Sheet title={strings.notifications.title}>
      {!query.data ? (
        <CardFallback query={query} className="min-h-64" />
      ) : query.data.items.length === 0 ? (
        <Text className="font-sans text-sm text-ink-secondary">{strings.notifications.none}</Text>
      ) : (
        query.data.items.map((item) => <NotificationLine key={item.id} item={item} />)
      )}
    </Sheet>
  );
}

function NotificationLine({ item }: { item: Notification }) {
  const { title, body, createdAt, read, link } = item;
  const route = routeFor(link);
  const classes = 'border-b border-line-subtle py-3';
  const content = (
    <>
      <View className="flex-row items-center gap-2">
        {!read && <StatusDot tone="warning" />}
        <Text className={`flex-1 text-sm text-ink-primary ${read ? 'font-sans' : 'font-semibold'}`}>
          {title}
        </Text>
        <Text className="font-sans text-xs text-ink-secondary">{formatTime(parseIso(createdAt))}</Text>
      </View>
      <View className="mt-1 flex-row items-center gap-2">
        <Text className="flex-1 font-sans text-xs leading-5 text-ink-secondary">{body}</Text>
        {route && <ChevronRight size={16} color={colors.text.secondary} />}
      </View>
    </>
  );
  if (!route) return <View className={classes}>{content}</View>;
  return (
    <Pressable
      // Takes the place of this sheet, so "back" leads to Home.
      onPress={() => router.dismissTo(route)}
      accessibilityRole="button"
      className={`${classes} active:opacity-70`}
    >
      {content}
    </Pressable>
  );
}
