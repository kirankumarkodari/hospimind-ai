import { Button } from '@hospimind/ui-native';
import { Text, View } from 'react-native';
import { strings } from '../strings';

/** A full-screen message for when the app or a screen cannot be shown. */
export function MessageScreen({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-surface-base p-6">
      <Text accessibilityRole="alert" className="text-center font-sans text-md text-ink-primary">
        {message}
      </Text>
      {onRetry && <Button onPress={onRetry}>{strings.tryAgain}</Button>}
    </View>
  );
}
