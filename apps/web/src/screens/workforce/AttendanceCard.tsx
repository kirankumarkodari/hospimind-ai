import { useGetAttendanceByCategory } from '@hospimind/contracts';
import { attendanceTone, formatCount, formatPercent, percentOf } from '@hospimind/domain';
import { Card, ProgressBar, SectionHeader } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

export interface AttendanceCardProps {
  branch: string;
  /** The branch in words, for the title. */
  scope: string;
}

export function AttendanceCard({ branch, scope }: AttendanceCardProps) {
  const query = useGetAttendanceByCategory({ branch }, { query: { placeholderData: keepPreviousData } });
  if (!query.data) return <CardFallback query={query} className="min-h-96" />;
  const { shiftLabel, items } = query.data;
  return (
    <Card className={query.isPlaceholderData ? 'opacity-60' : ''}>
      <SectionHeader
        title={strings.attendance.title(scope)}
        aside={strings.attendance.aside(shiftLabel.toLowerCase())}
      />
      {items.length === 0 && <p className="mt-4 text-ink-secondary">{strings.attendance.none}</p>}
      <ul className="mt-4 flex flex-col gap-4">
        {items.map(({ category, present, rostered }) => {
          // Rounded first, so the colour always agrees with the number beside it.
          const pct = Math.round(percentOf(present, rostered));
          const tone = attendanceTone(pct);
          return (
            <li
              key={category}
              className="grid grid-cols-[10.5rem_minmax(0,1fr)_5rem_2.75rem] items-center gap-3"
            >
              <span>{category}</span>
              <ProgressBar pct={pct} tone={tone} />
              <span className="text-right font-display text-ink-secondary tabular-nums">
                {strings.attendance.count(formatCount(present), formatCount(rostered))}
              </span>
              <span
                className={`text-right font-semibold tabular-nums ${tone === 'warning' ? 'text-orange-300' : ''}`}
              >
                {formatPercent(pct)}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
