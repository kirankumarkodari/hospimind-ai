import { colors } from '@hospimind/tokens';
import { useId } from 'react';
import Svg, { Circle, Defs, LinearGradient, Polygon, Polyline, Stop } from 'react-native-svg';

const WIDTH = 56;
const HEIGHT = 24;
/** Room for the line's thickness and the end dot. */
const PAD = 3;

/** A tiny trend line with no axis. Hidden from screen readers: the number beside it is the information. */
export function Sparkline({ values, tone }: { values: readonly number[]; tone: 'good' | 'warning' }) {
  const gradientId = useId();
  if (values.length < 2) return null;

  const color = colors.tone[tone];
  const min = Math.min(...values);
  const range = Math.max(...values) - min;
  const points = values.map((value, index) => ({
    x: PAD + (index / (values.length - 1)) * (WIDTH - 2 * PAD),
    // SVG's y grows downwards. A flat trend has no range, so it is drawn through the middle.
    y: HEIGHT - PAD - (range === 0 ? 0.5 : (value - min) / range) * (HEIGHT - 2 * PAD),
  }));
  const line = points.map(({ x, y }) => `${x},${y}`).join(' ');
  const last = points[points.length - 1];

  return (
    <Svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      height={HEIGHT}
      // Gives way when the number beside it is long.
      style={{ flexShrink: 1, width: WIDTH }}
      aria-hidden
    >
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="0.4" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Polygon points={`${PAD},${HEIGHT} ${line} ${WIDTH - PAD},${HEIGHT}`} fill={`url(#${gradientId})`} />
      <Polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {last && <Circle cx={last.x} cy={last.y} r="3" fill={color} />}
    </Svg>
  );
}
