/**
 * Turns the design tokens into class names, e.g. `bg-surface-card`. The names are the same as on web.
 * Two things differ, because a phone has no CSS engine: sizes are plain pixels, and every font
 * weight is its own font family (`font-semibold` would not find the right file).
 */
import { colors, radii, typography } from '@hospimind/tokens';
import type { Config } from 'tailwindcss';

const px = (values: Record<string, number>): Record<string, string> =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, `${value}px`]));

export default {
  content: ['./app/**/*.tsx', './src/**/*.tsx', '../../packages/ui-native/src/**/*.tsx'],
  presets: [require('nativewind/preset')],
  // The app is always dark, whatever the phone is set to. NativeWind's default would follow the phone.
  darkMode: 'class',
  theme: {
    colors: {
      transparent: 'transparent',
      surface: colors.bg,
      line: colors.border,
      ink: colors.text,
      teal: colors.teal,
      orange: colors.orange,
      yellow: colors.yellow,
      blue: colors.blue,
      red: colors.red,
    },
    fontFamily: {
      sans: 'Inter_400Regular',
      medium: 'Inter_500Medium',
      semibold: 'Inter_600SemiBold',
      display: 'Sora_600SemiBold',
    },
    fontSize: px(typography.size),
    extend: {
      borderRadius: px(radii),
      letterSpacing: { eyebrow: `${typography.eyebrowTracking * typography.size.xs}px` },
    },
  },
} satisfies Config;
