import { useGetNotifications, type Notification } from '@hospimind/contracts';
import { Button, Card, SectionHeader, useToast } from '@hospimind/ui-native';
import { Text } from 'react-native';
import { ALERT_DELAY_SECONDS, scheduleAlert } from '../../alerts';
import { routeFor } from '../../routeFor';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

const text = strings.alerts;

/** Shows how an urgent alert reaches the owner. The phone asks for permission here, not at the start. */
export function SampleAlertCard() {
  const toast = useToast();
  const query = useGetNotifications();
  if (!query.data) return <CardFallback query={query} className="min-h-32" />;

  // The newest urgent one that is still open, and that the phone has a screen for.
  const alert = query.data.items.find(
    ({ severity, read, link }) => severity === 'urgent' && !read && routeFor(link),
  );
  const send = async (item: Notification) => {
    try {
      const allowed = await scheduleAlert(item);
      toast(allowed ? text.scheduled(ALERT_DELAY_SECONDS) : text.notAllowed);
    } catch (error) {
      console.error(error);
      toast(strings.actionFailed);
    }
  };
  return (
    <Card>
      <SectionHeader title={text.title} />
      <Text className="mt-2 font-sans text-sm leading-5 text-ink-secondary">
        {alert ? text.intro(alert.title) : text.none}
      </Text>
      {alert && (
        <Button className="mt-3" onPress={() => void send(alert)}>
          {text.send}
        </Button>
      )}
    </Card>
  );
}
