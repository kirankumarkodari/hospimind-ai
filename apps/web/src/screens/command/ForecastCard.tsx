import { useGetBedForecast, type Forecast, type ForecastPoint } from '@hospimind/contracts';
import { formatCount, formatDayMonth, parseIso } from '@hospimind/domain';
import { chart, colors } from '@hospimind/tokens';
import { AiBadge, Card, SectionHeader } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';
import { niceAxis } from './axis';

const CHART_HEIGHT = 250;
const [line] = chart.series;

export function ForecastCard({ branch }: { branch: string }) {
  const query = useGetBedForecast({ branch }, { query: { placeholderData: keepPreviousData } });
  if (!query.data) return <CardFallback query={query} className="min-h-96" />;
  const { title, subtitle, note } = query.data;
  return (
    <Card className={query.isPlaceholderData ? 'opacity-60' : ''}>
      <SectionHeader title={title} badge={<AiBadge>{strings.forecast.badge}</AiBadge>} />
      <p className="mt-1 text-xs text-ink-secondary">{subtitle}</p>
      <div className="mt-4" aria-hidden="true">
        <ForecastChart forecast={query.data} />
      </div>
      <ForecastTable title={title} points={query.data.points} />
      <p className="mt-3 text-xs text-ink-secondary">{note}</p>
    </Card>
  );
}

function ForecastChart({ forecast: { points, safeLimit, safeLimitLabel } }: { forecast: Forecast }) {
  const { ticks, domain } = niceAxis(
    Math.min(...points.map((point) => point.low)),
    Math.max(...points.map((point) => point.high), safeLimit ?? 0),
  );
  const peak = points.find((point) => point.isPeak);
  const axis = { fill: chart.axis, fontSize: 12 };
  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      {/* The screen-reader table below replaces Recharts' own keyboard layer. */}
      <ComposedChart
        data={points}
        margin={{ top: 16, right: 24, bottom: 0, left: 0 }}
        accessibilityLayer={false}
      >
        <CartesianGrid syncWithTicks vertical={false} stroke={chart.grid} />
        <XAxis
          dataKey="label"
          axisLine={false}
          tickLine={false}
          tickMargin={10}
          interval={0}
          tick={({ x, y, payload }: { x: number; y: number; payload: { value: string } }) => (
            <text
              x={x}
              y={y}
              dy={9}
              textAnchor="middle"
              {...axis}
              {...(payload.value === peak?.label && { fill: colors.text.primary, fontWeight: 600 })}
            >
              {payload.value}
            </text>
          )}
        />
        <YAxis
          width={40}
          axisLine={false}
          tickLine={false}
          tick={axis}
          ticks={ticks}
          domain={domain}
          tickFormatter={formatCount}
        />
        <Tooltip content={<ForecastTooltip />} cursor={{ stroke: chart.axis }} isAnimationActive={false} />
        <Area
          dataKey={(point: ForecastPoint) => [point.low, point.high]}
          stroke="none"
          fill={line}
          fillOpacity={0.2}
          activeDot={false}
          isAnimationActive={false}
        />
        {safeLimit !== undefined && (
          <ReferenceLine
            y={safeLimit}
            stroke={colors.orange[400]}
            strokeDasharray="6 4"
            label={{
              value: safeLimitLabel,
              position: 'insideBottomRight',
              fill: colors.orange[300],
              fontSize: 11,
            }}
          />
        )}
        <Line
          dataKey="value"
          stroke={line}
          strokeWidth={2}
          dot={{ r: 3, fill: line, strokeWidth: 0 }}
          activeDot={{ r: 5, fill: line, strokeWidth: 0 }}
          isAnimationActive={false}
        />
        {peak && (
          <ReferenceDot
            x={peak.label}
            y={peak.value}
            r={5}
            fill={colors.orange[400]}
            stroke="none"
            label={<PeakLabel peak={peak} />}
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

const PEAK_BOX = { width: 108, height: 26 };

interface PeakLabelProps {
  peak: ForecastPoint;
  /** Filled in by Recharts: the box around the peak's dot. */
  viewBox?: { x: number; y: number; width: number };
}

function PeakLabel({ peak, viewBox }: PeakLabelProps) {
  if (!viewBox) return null;
  const centre = viewBox.x + viewBox.width / 2;
  const y = viewBox.y - PEAK_BOX.height - 8;
  return (
    <g>
      <rect
        x={centre - PEAK_BOX.width / 2}
        y={y}
        {...PEAK_BOX}
        rx="8"
        fill={colors.bg.ai}
        stroke={colors.border.ai}
      />
      <text
        x={centre}
        y={y + PEAK_BOX.height / 2}
        dy="0.35em"
        textAnchor="middle"
        fill={colors.text.primary}
        fontSize="12"
        fontWeight="600"
      >
        {strings.forecast.peak(formatCount(peak.value), formatCount(peak.high - peak.value))}
      </text>
    </g>
  );
}

/** Recharts fills in the props when the pointer is over the chart. */
function ForecastTooltip({ active, payload }: { active?: boolean; payload?: { payload: ForecastPoint }[] }) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="rounded-md border border-line-strong bg-surface-card px-3 py-2 text-xs shadow-lg">
      <p className="text-ink-secondary">{dayName(point)}</p>
      <p className="text-sm font-semibold">{strings.forecast.beds(formatCount(point.value))}</p>
      <p className="text-ink-secondary">
        {strings.forecast.range(formatCount(point.low), formatCount(point.high))}
      </p>
    </div>
  );
}

/** The same numbers for screen readers, which cannot read the drawing. */
function ForecastTable({ title, points }: { title: string; points: ForecastPoint[] }) {
  const { columns } = strings.forecast;
  return (
    <table className="sr-only">
      <caption>{title}</caption>
      <thead>
        <tr>
          <th scope="col">{columns.day}</th>
          <th scope="col">{columns.expected}</th>
          <th scope="col">{columns.low}</th>
          <th scope="col">{columns.high}</th>
        </tr>
      </thead>
      <tbody>
        {points.map((point) => (
          <tr key={point.date ?? point.label}>
            <th scope="row">{dayName(point)}</th>
            <td>{formatCount(point.value)}</td>
            <td>{formatCount(point.low)}</td>
            <td>{formatCount(point.high)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function dayName({ label, date }: ForecastPoint): string {
  return date ? `${label} ${formatDayMonth(parseIso(date))}` : label;
}
