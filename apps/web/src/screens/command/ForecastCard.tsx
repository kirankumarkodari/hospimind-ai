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
import { niceAxis } from '../../charts/axis';
import { ChartCallout } from '../../charts/ChartCallout';
import { ChartTable } from '../../charts/ChartTable';
import { ChartTooltipBox } from '../../charts/ChartTooltipBox';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

const CHART_HEIGHT = 250;
const [line] = chart.series;
const { columns } = strings.forecast;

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
      <ChartTable
        caption={title}
        columns={[columns.day, columns.expected, columns.low, columns.high]}
        rows={query.data.points.map((point) => [
          dayName(point),
          formatCount(point.value),
          formatCount(point.low),
          formatCount(point.high),
        ])}
      />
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
            label={
              <ChartCallout
                text={strings.forecast.peak(formatCount(peak.value), formatCount(peak.high - peak.value))}
                width={108}
                tone="ai"
                place="above"
              />
            }
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/** Recharts fills in the props when the pointer is over the chart. */
function ForecastTooltip({ active, payload }: { active?: boolean; payload?: { payload: ForecastPoint }[] }) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <ChartTooltipBox
      title={dayName(point)}
      value={strings.forecast.beds(formatCount(point.value))}
      note={strings.forecast.range(formatCount(point.low), formatCount(point.high))}
    />
  );
}

function dayName({ label, date }: ForecastPoint): string {
  return date ? `${label} ${formatDayMonth(parseIso(date))}` : label;
}
