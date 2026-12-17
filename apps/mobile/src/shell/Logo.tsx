import { colors } from '@hospimind/tokens';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export function Logo() {
  return (
    <Svg viewBox="0 0 40 40" width={36} height={36}>
      <Rect width="40" height="40" rx="11" fill={colors.teal[600]} />
      <Path
        d="M16 10h8v6h6v8h-6v6h-8v-6h-6v-8h6z"
        fill={colors.teal[900]}
        stroke={colors.text.primary}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <Circle cx="20" cy="20" r="3" fill={colors.orange[500]} />
    </Svg>
  );
}
