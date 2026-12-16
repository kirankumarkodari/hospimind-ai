import { useGetWeeklyReferrals, type WeekCount } from '@hospimind/contracts';
import { formatCount, percentOf } from '@hospimind/domain';
import { Card, SectionHeader } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

export function WeeklyReferralsCard({ branch }: { branch: string }) {
  const query = useGetWeeklyReferrals({ branch }, { query: { placeholderData: keepPreviousData } });
  if (!query.data) return <CardFallback query={query} className="min-h-64" />;
  return (
    <Card className={`flex flex-col ${query.isPlaceholderData ? 'opacity-60' : ''}`}>
      <SectionHeader title={strings.weekly.title} aside={strings.weekly.aside} />
      {query.data.length === 0 ? (
        <p className="mt-4 text-ink-secondary">{strings.weekly.none}</p>
      ) : (
        <WeekBars weeks={query.data} />
      )}
    </Card>
  );
}

/** Every bar has its number written on it, so this needs no axis, tooltip or chart library. */
function WeekBars({ weeks }: { weeks: WeekCount[] }) {
  const highest = Math.max(...weeks.map(({ count }) => count));
  return (
    <ol className="mt-auto flex gap-3 pt-4 text-center text-xs tabular-nums">
      {weeks.map(({ label, count }, index) => {
        const latest = index === weeks.length - 1;
        return (
          <li key={label} className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-37 flex-col justify-end">
              <span className={`mb-1 ${latest ? 'font-semibold' : 'text-ink-secondary'}`}>
                {formatCount(count)}
              </span>
              {/* The highest week takes 85% of the box; the rest is room for the numbers. */}
              <div
                className={`rounded-t-sm ${latest ? 'bg-linear-to-b from-teal-300 to-teal-500' : 'bg-teal-600/55'}`}
                style={{ height: `${percentOf(count, highest) * 0.85}%` }}
              />
            </div>
            <span className="mt-1.5 text-ink-secondary">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
