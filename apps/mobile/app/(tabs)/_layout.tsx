import { colors, radii } from '@hospimind/tokens';
import { Tabs } from 'expo-router';
import House from 'lucide-react-native/icons/house';
import Sparkle from 'lucide-react-native/icons/sparkle';
import SquareCheckBig from 'lucide-react-native/icons/square-check-big';
import UserRound from 'lucide-react-native/icons/user-round';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_HEIGHT, TAB_BAR_MARGIN } from '../../src/shell/tabBar';
import { strings } from '../../src/strings';
import { useMayAsk } from '../../src/useCan';

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  const mayAsk = useMayAsk();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.teal[300],
        tabBarInactiveTintColor: colors.text.secondary,
        tabBarLabelStyle: { fontFamily: 'Inter_500Medium', fontSize: 11, lineHeight: 16 },
        tabBarItemStyle: { paddingVertical: 4 },
        // A rounded bar that floats above the screen, as in the design.
        tabBarStyle: {
          position: 'absolute',
          bottom: bottom + TAB_BAR_MARGIN,
          marginHorizontal: TAB_BAR_MARGIN,
          height: TAB_BAR_HEIGHT,
          paddingBottom: 0,
          borderRadius: radii.xl,
          borderWidth: 1,
          borderTopWidth: 1,
          borderColor: colors.border.strong,
          backgroundColor: colors.bg.sidebar,
          elevation: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: strings.tabs.home, tabBarIcon: ({ color }) => <House size={22} color={color} /> }}
      />
      <Tabs.Screen
        name="ask"
        options={{
          title: strings.tabs.ask,
          // null takes the tab off the bar.
          href: mayAsk ? undefined : null,
          // The chat has its own back button, and needs the room for the text box.
          tabBarStyle: { display: 'none' },
          tabBarIcon: () => <Sparkle size={22} color={colors.orange[400]} fill={colors.orange[400]} />,
        }}
      />
      <Tabs.Screen
        name="approvals"
        options={{
          title: strings.tabs.approvals,
          // As in the design. The screen has its own back button.
          tabBarStyle: { display: 'none' },
          tabBarIcon: ({ color }) => <SquareCheckBig size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{ title: strings.tabs.me, tabBarIcon: ({ color }) => <UserRound size={22} color={color} /> }}
      />
    </Tabs>
  );
}
