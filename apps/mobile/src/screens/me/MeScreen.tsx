import { useGetBranches, useGetMe, type Me } from '@hospimind/contracts';
import { Button, Card, SectionHeader, useToast } from '@hospimind/ui-native';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isMock } from '../../apiMode';
import { CardFallback } from '../../shell/CardFallback';
import { ScreenBackground } from '../../shell/ScreenBackground';
import { TAB_BAR_SPACE } from '../../shell/tabBar';
import { strings } from '../../strings';
import { SampleAlertCard } from './SampleAlertCard';

const text = strings.me;

/** The signed-in user. There is no design for this screen. */
export function MeScreen() {
  const { top, bottom } = useSafeAreaInsets();
  const toast = useToast();
  const query = useGetMe();
  return (
    <View className="flex-1 bg-surface-base">
      <ScreenBackground />
      <ScrollView
        contentContainerStyle={{
          paddingTop: top + 20,
          paddingBottom: bottom + TAB_BAR_SPACE,
          paddingHorizontal: 16,
          gap: 12,
        }}
      >
        <Text accessibilityRole="header" className="px-1 font-display text-xl text-ink-primary">
          {strings.tabs.me}
        </Text>
        {query.data ? <Profile me={query.data} /> : <CardFallback query={query} className="min-h-40" />}
        {/* With a real server the data is real, and the server sends the alerts. */}
        {isMock && (
          <>
            <SampleAlertCard />
            <Card>
              <SectionHeader title={strings.illustrativeData} />
              <Text className="mt-2 font-sans text-sm leading-5 text-ink-secondary">{text.sampleData}</Text>
            </Card>
          </>
        )}
        {/* Real sign-in comes with the backend. */}
        <Button onPress={() => toast(strings.comingSoonDemo)}>{text.signOut}</Button>
      </ScrollView>
    </View>
  );
}

function Profile({ me: { name, initials, title, tenantName, branchScope } }: { me: Me }) {
  const { data: branches = [] } = useGetBranches();
  const access = branchScope.includes('*')
    ? text.allBranches
    : branches
        .filter(({ id }) => branchScope.includes(id))
        .map((branch) => branch.name)
        .join(', ');
  return (
    <Card>
      <View className="flex-row items-center gap-3">
        <View aria-hidden className="h-12 w-12 items-center justify-center rounded-pill bg-teal-500">
          <Text className="font-semibold text-md text-ink-inverse">{initials}</Text>
        </View>
        <View className="flex-1">
          <Text className="font-semibold text-md text-ink-primary">{name}</Text>
          <Text className="font-sans text-sm text-ink-secondary">{title}</Text>
        </View>
      </View>
      <View className="mt-4 gap-2 border-t border-line-subtle pt-3">
        <Fact label={text.hospital} value={tenantName} />
        <Fact label={text.branches} value={access} />
      </View>
    </Card>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View accessible className="flex-row justify-between gap-4">
      <Text className="font-sans text-sm text-ink-secondary">{label}</Text>
      <Text className="flex-1 text-right font-sans text-sm text-ink-primary">{value}</Text>
    </View>
  );
}
