import { Text } from 'react-native';
import { isMock } from '../apiMode';
import { strings } from '../strings';

/** Says that the numbers are sample data. With a real server it shows nothing. */
export function IllustrativeBadge() {
  if (!isMock) return null;
  return (
    <Text className="rounded-pill border border-line-strong bg-surface-inset px-2 py-0.5 font-sans text-xs text-ink-secondary">
      {strings.illustrativeData}
    </Text>
  );
}
