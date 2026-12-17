import { Pressable, Text } from 'react-native';

export interface ChipProps {
  children: string;
  onPress: () => void;
  /** Set it when the chip is one of several choices. Leave it out when the chip is only a shortcut. */
  selected?: boolean;
  disabled?: boolean;
}

/** A small rounded button, e.g. a suggested question. */
export function Chip({ children, onPress, selected, disabled = false }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      hitSlop={4}
      className={`min-h-9 justify-center rounded-pill border px-3.5 py-1.5 ${selected ? 'border-teal-400 bg-teal-900' : 'border-line-strong bg-surface-cardHover'} ${disabled ? 'opacity-60' : 'active:opacity-70'}`}
    >
      <Text className="font-sans text-sm text-ink-primary">{children}</Text>
    </Pressable>
  );
}
