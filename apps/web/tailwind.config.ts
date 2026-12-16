/**
 * Turns the design tokens into Tailwind class names, e.g. `bg-surface-card`, `text-ink-secondary`.
 * `colors` replaces Tailwind's own palette, so a colour outside the tokens has no class at all.
 * Tailwind's spacing scale already matches `spacing` in the tokens.
 */
import { colors, radii, typography } from '@hospimind/tokens';

const rem = (px: number): string => `${px / 16}rem`;
const mapValues = <V, R>(values: Record<string, V>, change: (value: V) => R): Record<string, R> =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, change(value)]));

export default {
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      surface: colors.bg,
      line: colors.border,
      ink: colors.text,
      teal: colors.teal,
      orange: colors.orange,
      yellow: colors.yellow,
      blue: colors.blue,
      red: colors.red,
      bed: colors.status,
    },
    extend: {
      borderRadius: mapValues(radii, (px) => `${px}px`),
      fontFamily: typography.fontFamily,
      fontSize: mapValues(typography.size, rem),
      letterSpacing: { eyebrow: `${typography.eyebrowTracking}em` },
    },
  },
};
