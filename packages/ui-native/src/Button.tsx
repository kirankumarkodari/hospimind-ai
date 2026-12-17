import { colors } from '@hospimind/tokens';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text } from 'react-native';

const { teal, orange } = colors;

const VARIANTS = {
  /** The main action on a screen. */
  primary: { gradient: [teal[400], teal[500]], text: 'text-ink-inverse', box: '' },
  /** Acts on something that needs attention now. */
  urgent: { gradient: [orange[400], orange[500]], text: 'text-ink-inverse', box: '' },
  secondary: {
    gradient: null,
    text: 'text-ink-primary',
    box: 'border border-line-strong bg-surface-cardHover',
  },
} as const;

export interface ButtonProps {
  children: string;
  onPress: () => void;
  variant?: keyof typeof VARIANTS;
  disabled?: boolean;
  /** Read out instead of the text, when several buttons on a screen say the same. */
  label?: string;
  className?: string;
}

export function Button({
  children,
  onPress,
  variant = 'secondary',
  disabled = false,
  label,
  className = '',
}: ButtonProps) {
  const { gradient, text, box } = VARIANTS[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      // 44 px high: the smallest size that is easy to hit with a thumb.
      className={`min-h-11 items-center justify-center overflow-hidden rounded-md px-4 ${box} ${disabled ? 'opacity-60' : 'active:opacity-70'} ${className}`}
    >
      {gradient && <LinearGradient colors={gradient} style={StyleSheet.absoluteFill} />}
      <Text className={`font-semibold text-sm ${text}`}>{children}</Text>
    </Pressable>
  );
}
