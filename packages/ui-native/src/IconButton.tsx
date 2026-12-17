import { colors } from '@hospimind/tokens';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

const SIZES = {
  /** Smaller than a thumb, so it also reacts to a tap just outside it. */
  sm: { box: 'h-9 w-9', hitSlop: 6 },
  md: { box: 'h-11 w-11', hitSlop: 0 },
  lg: { box: 'h-12 w-12', hitSlop: 0 },
} as const;

export interface IconButtonProps {
  /** The icon. */
  children: ReactNode;
  /** Read out by screen readers, because an icon has no words. */
  label: string;
  onPress: () => void;
  variant?: 'urgent' | 'secondary';
  size?: keyof typeof SIZES;
  disabled?: boolean;
}

/** A round button with only an icon. */
export function IconButton({
  children,
  label,
  onPress,
  variant = 'secondary',
  size = 'md',
  disabled = false,
}: IconButtonProps) {
  const { box, hitSlop } = SIZES[size];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={hitSlop}
      className={`items-center justify-center overflow-hidden rounded-pill ${box} ${variant === 'secondary' ? 'border border-line-strong bg-surface-cardHover' : ''} ${disabled ? 'opacity-60' : 'active:opacity-70'}`}
    >
      {variant === 'urgent' && (
        <LinearGradient colors={[colors.orange[400], colors.orange[500]]} style={StyleSheet.absoluteFill} />
      )}
      {/* In a box of its own, so the browser preview also draws it above the gradient. */}
      <View>{children}</View>
    </Pressable>
  );
}
