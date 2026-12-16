import { colors } from '@hospimind/tokens';

const HEIGHT = 26;
const TONES = {
  ai: { fill: colors.bg.ai, stroke: colors.border.ai },
  good: { fill: colors.bg.ai, stroke: colors.teal[500] },
} as const;

export interface ChartCalloutProps {
  text: string;
  width: number;
  tone: keyof typeof TONES;
  /** "above" sits centred over the dot. "below" ends under it, for a dot at the right edge. */
  place: 'above' | 'below';
  /** Filled in by Recharts: the box around the dot. */
  viewBox?: { x: number; y: number; width: number; height: number };
}

/** A small box with words next to one dot of a chart. Pass it as the `label` of a ReferenceDot. */
export function ChartCallout({ text, width, tone, place, viewBox }: ChartCalloutProps) {
  if (!viewBox) return null;
  const centre = viewBox.x + viewBox.width / 2;
  const x = place === 'above' ? centre - width / 2 : centre - width;
  // Further away when below, so the box stays clear of a line that rises to the dot from the left.
  const y = place === 'above' ? viewBox.y - HEIGHT - 8 : viewBox.y + viewBox.height + 54;
  return (
    <g>
      <rect x={x} y={y} width={width} height={HEIGHT} rx="8" {...TONES[tone]} />
      <text
        x={x + width / 2}
        y={y + HEIGHT / 2}
        dy="0.35em"
        textAnchor="middle"
        fill={colors.text.primary}
        fontSize="12"
        fontWeight="600"
      >
        {text}
      </text>
    </g>
  );
}
