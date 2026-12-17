import { ApprovalTypeFilter, useListApprovals, type Approval } from '@hospimind/contracts';
import { formatCount } from '@hospimind/domain';
import { Card, Chip } from '@hospimind/ui-native';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackHeader } from '../../shell/BackHeader';
import { CardFallback } from '../../shell/CardFallback';
import { ScreenBackground } from '../../shell/ScreenBackground';
import { useRefreshControl } from '../../shell/useRefreshControl';
import { strings } from '../../strings';
import { ApprovalCard } from './ApprovalCard';
import { PassPolicyCard } from './PassPolicyCard';

const text = strings.approvals;
const FILTERS = Object.values(ApprovalTypeFilter);
/** The most the API sends in one reply. */
const MAX_REQUESTS = 200;

/** 03 Owner approvals: only the requests that need the owner. The web app shows everyone's. */
export function ApprovalsScreen() {
  const { bottom } = useSafeAreaInsets();
  const refreshControl = useRefreshControl();
  const query = useListApprovals({ needsOwner: true, limit: MAX_REQUESTS });
  const { data } = query;
  return (
    <View className="flex-1 bg-surface-base">
      <ScreenBackground />
      <BackHeader title={text.title(data && formatCount(data.total))} subtitle={text.subtitle} />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: bottom + 24, gap: 12 }}
        refreshControl={refreshControl}
      >
        <PassPolicyCard />
        {data ? <Requests requests={data.items} /> : <CardFallback query={query} className="min-h-52" />}
      </ScrollView>
    </View>
  );
}

/** The chips filter only the list. "Approve 3" above always covers every type. */
function Requests({ requests }: { requests: readonly Approval[] }) {
  const [type, setType] = useState<ApprovalTypeFilter>('all');
  // The whole list is on the phone already, so changing the filter needs no call.
  const ofType = (filter: ApprovalTypeFilter) =>
    filter === 'all' ? requests : requests.filter((request) => request.type === filter);
  const shown = ofType(type);
  return (
    <>
      {requests.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          accessibilityLabel={text.typeFilter}
          // Lets the chips scroll to the edge of the screen, not only to the edge of the cards.
          className="-mx-4"
          contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
        >
          {FILTERS.map((filter) => (
            <Chip key={filter} selected={filter === type} onPress={() => setType(filter)}>
              {`${text.filters[filter]} ${formatCount(ofType(filter).length)}`}
            </Chip>
          ))}
        </ScrollView>
      )}
      {shown.length === 0 ? (
        <Card>
          <Text className="font-sans text-sm text-ink-secondary">{text.none}</Text>
        </Card>
      ) : (
        shown.map((request) => <ApprovalCard key={request.id} approval={request} />)
      )}
    </>
  );
}
