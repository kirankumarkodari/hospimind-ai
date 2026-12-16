import { useGetRevenueProjection, type RevenueProjection } from '@hospimind/contracts';
import { formatCrore } from '@hospimind/domain';
import { chart, colors } from '@hospimind/tokens';
import { AiBadge, Card, SectionHeader } from '@hospimind/ui-web';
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

type Point = RevenueProjection['points'][number];

const CHART_HEIGHT = 250;
const [line] = chart.series;
const { columns } = strings.projection;

const croreOrNone = (paise: number | null | undefined): string =>
  paise == null ? strings.projection.none : formatCrore(paise);

export function ProjectionCard() {
  const query = useGetRevenueProjection();
  if (!query.data) return <CardFallback query={query} className="min-h-96" />;
  const { title, points, note, projectedPaise, targetPaise } = query.data;
  return (
    <Card>
      <SectionHeader
        title={title}
        badge={<AiBadge>{strings.projection.badge}</AiBadge>}
        aside={strings.projection.legend}
      />
      <div className="mt-4" aria-hidden="true">
        <ProjectionChart projection={query.data} />
      </div>
      <ChartTable
        caption={title}
        columns={[columns.day, columns.actual, columns.forecast, columns.low, columns.high]}
        rows={points.map((point) => [
          point.label,
          croreOrNone(point.actualPaise),
          croreOrNone(point.forecastPaise),
          croreOrNone(point.lowPaise),
          croreOrNone(point.highPaise),
        ])}
      />
      <p
        className={`mt-3 text-xs ${projectedPaise < targetPaise ? 'text-orange-300' : 'text-ink-secondary'}`}
      >
        {note}
      </p>
    </Card>
  );
}

function ProjectionChart({ projection }: { projection: RevenueProjection }) {
  const { points, targetPaise, projectedPaise, rangePaise } = projection;
  const { ticks, domain } = niceAxis(0, Math.max(targetPaise, projectedPaise + rangePaise), 5);
  const today = points.filter((point) => point.actualPaise != null).at(-1);
  const monthEnd = points.at(-1);
  // One label a week, and the last day: 1, 8, 15, 22 and 31 Dec.
  const days = points.filter((_, index) => index % 7 === 0 && index < 28).map((point) => point.label);
  if (monthEnd) days.push(monthEnd.label);
  const axis = { fill: chart.axis, fontSize: 12 };

  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      {/* The screen-reader table replaces Recharts' own keyboard layer. */}
      <ComposedChart
        data={points}
        margin={{ top: 12, right: 24, bottom: 0, left: 0 }}
        accessibilityLayer={false}
      >
        <CartesianGrid syncWithTicks vertical={false} stroke={chart.grid} />
        <XAxis
          dataKey="label"
          axisLine={false}
          tickLine={false}
          tickMargin={10}
          ticks={days}
          interval={0}
          tick={axis}
        />
        <YAxis
          width={56}
          axisLine={false}
          tickLine={false}
          tick={axis}
          // The bottom line is always zero, so it needs no label.
          ticks={ticks.slice(1)}
          domain={domain}
          tickFormatter={formatCrore}
        />
        <Tooltip content={<ProjectionTooltip />} cursor={{ stroke: chart.axis }} isAnimationActive={false} />
        <Area
          dataKey={({ lowPaise, highPaise }: Point) =>
            lowPaise == null || highPaise == null ? null : [lowPaise, highPaise]
          }
          stroke="none"
          fill={line}
          fillOpacity={0.2}
          activeDot={false}
          isAnimationActive={false}
        />
        <ReferenceLine
          y={targetPaise}
          stroke={colors.orange[400]}
          strokeDasharray="6 4"
          label={{
            value: strings.projection.target(formatCrore(targetPaise)),
            position: 'insideBottomRight',
            fill: colors.orange[300],
            fontSize: 11,
          }}
        />
        <Line
          dataKey="forecastPaise"
          stroke={line}
          strokeWidth={2}
          strokeDasharray="6 5"
          dot={false}
          activeDot={{ r: 5, fill: line, strokeWidth: 0 }}
          isAnimationActive={false}
        />
        <Line
          dataKey="actualPaise"
          stroke={colors.teal[300]}
          strokeWidth={3}
          strokeLinecap="round"
          dot={false}
          activeDot={{ r: 5, fill: colors.teal[300], strokeWidth: 0 }}
          isAnimationActive={false}
        />
        {today?.actualPaise != null && (
          <ReferenceDot x={today.label} y={today.actualPaise} r={5} fill={colors.teal[300]} stroke="none" />
        )}
        {monthEnd && (
          <ReferenceDot
            x={monthEnd.label}
            y={projectedPaise}
            r={5}
            fill={line}
            stroke="none"
            label={
              <ChartCallout
                text={strings.projection.monthEnd(formatCrore(projectedPaise), formatCrore(rangePaise))}
                width={148}
                tone="good"
                place="below"
              />
            }
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/** Recharts fills in the props when the pointer is over the chart. */
function ProjectionTooltip({ active, payload }: { active?: boolean; payload?: { payload: Point }[] }) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  const { label, actualPaise, forecastPaise, lowPaise, highPaise } = point;
  // Today has both values. It is already billed, so it reads as an actual day.
  return actualPaise != null ? (
    <ChartTooltipBox title={label} value={formatCrore(actualPaise)} note={strings.projection.billed} />
  ) : (
    <ChartTooltipBox
      title={label}
      value={croreOrNone(forecastPaise)}
      note={strings.projection.range(croreOrNone(lowPaise), croreOrNone(highPaise))}
    />
  );
}
