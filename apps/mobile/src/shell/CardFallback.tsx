import { Button, Card } from '@hospimind/ui-native';
import { Text, View } from 'react-native';
import { strings } from '../strings';

export interface CardFallbackProps {
  /** The result of any generated query hook. */
  query: { isPending: boolean; isFetching: boolean; refetch: () => unknown };
  className?: string;
}

/** Stands in for a card that has no data yet: an empty card while loading, or an error with a retry. */
export function CardFallback({ query, className = '' }: CardFallbackProps) {
  if (query.isPending) {
    return (
      <View accessible accessibilityRole="progressbar" accessibilityLabel={strings.loading}>
        <Card className={className} />
      </View>
    );
  }
  return (
    <Card className={className}>
      <Text accessibilityRole="alert" className="mb-3 font-sans text-sm text-ink-primary">
        {strings.loadFailed}
      </Text>
      <Button onPress={() => void query.refetch()} disabled={query.isFetching}>
        {strings.tryAgain}
      </Button>
    </Card>
  );
}
