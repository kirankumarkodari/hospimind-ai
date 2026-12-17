import { colors } from '@hospimind/tokens';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

const { bg, orange } = colors;
const TOP_TO_BOTTOM = { colors: [bg.cardHover, bg.raised], end: { x: 0, y: 1 } } as const;

const VARIANTS = {
  plain: { border: 'border-line-strong', gradient: TOP_TO_BOTTOM },
  /** Same card with an orange edge: the number inside needs attention. */
  warning: { border: 'border-line-ai', gradient: TOP_TO_BOTTOM },
  /** Warm glow for AI-written content. */
  ai: { border: 'border-line-ai', gradient: { colors: [orange[900], bg.ai], end: { x: 0.6, y: 0.6 } } },
} as const;

const PADDING = { tile: 'p-3.5', panel: 'p-4' } as const;

export interface CardProps {
  children?: ReactNode;
  variant?: keyof typeof VARIANTS;
  padding?: keyof typeof PADDING;
  className?: string;
  /** Makes the whole card one button. */
  onPress?: () => void;
  /** Read out by screen readers after the card's text: what a tap does. */
  hint?: string;
}

export function Card({
  children,
  variant = 'plain',
  padding = 'panel',
  className = '',
  onPress,
  hint,
}: CardProps) {
  const { border, gradient } = VARIANTS[variant];
  const classes = `overflow-hidden rounded-xl border ${border} ${PADDING[padding]} ${className}`;
  // React Native has no CSS gradients. This one is a layer of its own, behind the content.
  const background = <LinearGradient {...gradient} start={{ x: 0, y: 0 }} style={StyleSheet.absoluteFill} />;

  if (!onPress) {
    return (
      <View className={classes}>
        {background}
        {children}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={hint}
      className={`${classes} active:opacity-70`}
    >
      {background}
      {children}
    </Pressable>
  );
}
