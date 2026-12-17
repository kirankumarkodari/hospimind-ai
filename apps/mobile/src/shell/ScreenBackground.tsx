import { colors } from '@hospimind/tokens';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';

/** The dark background with a teal glow at the top. Put it first inside a full-screen view. */
export function ScreenBackground() {
  return (
    <LinearGradient
      colors={[colors.teal[900], colors.bg.base, colors.bg.base, colors.bg.raised]}
      locations={[0, 0.35, 0.7, 1]}
      style={StyleSheet.absoluteFill}
    />
  );
}
