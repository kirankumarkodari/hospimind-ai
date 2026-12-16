import { useId } from 'react';

const WIDTH = 64;
const HEIGHT = 24;
/** Room for the line's thickness and the end dot. */
const PAD = 3;

/** A tiny trend line with no axis. Hidden from screen readers: the number beside it is the information. */
export function Sparkline({ values, tone }: { values: readonly number[]; tone: 'good' | 'warning' }) {
  const gradientId = useId();
  if (values.length < 2) return null;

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
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      width={WIDTH}
      height={HEIGHT}
      className={`min-w-0 ${tone === 'warning' ? 'text-orange-400' : 'text-teal-400'}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.4" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`${PAD},${HEIGHT} ${line} ${WIDTH - PAD},${HEIGHT}`} fill={`url(#${gradientId})`} />
      <polyline
        points={line}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {last && <circle cx={last.x} cy={last.y} r="3" fill="currentColor" />}
    </svg>
  );
}
