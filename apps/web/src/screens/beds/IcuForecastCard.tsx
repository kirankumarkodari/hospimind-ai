import { useGetIcuForecast, type IcuForecast } from '@hospimind/contracts';
import { formatCount, isNearlyFull, percentOf } from '@hospimind/domain';
import { AiBadge, Card, SectionHeader } from '@hospimind/ui-web';
import { keepPreviousData } from '@tanstack/react-query';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

export function IcuForecastCard({ branch }: { branch: string }) {
  const query = useGetIcuForecast({ branch }, { query: { placeholderData: keepPreviousData } });
  if (!query.data) return <CardFallback query={query} className="min-h-64" />;
  const { points, note } = query.data;
  const tight = points.some(({ occupied, capacity }) => isNearlyFull(occupied, capacity));
  return (
    <Card className={query.isPlaceholderData ? 'opacity-60' : ''}>
      <SectionHeader
        title={strings.icuForecast.title}
        badge={points.length > 0 && <AiBadge>{strings.icuForecast.badge}</AiBadge>}
      />
      {points.length > 0 && <IcuBars points={points} />}
      <p className={`mt-3 text-xs ${tight ? 'text-orange-300' : 'text-ink-secondary'}`}>{note}</p>
    </Card>
  );
}

/** Every bar has its numbers written on it, so this needs no axis, tooltip or chart library. */
function IcuBars({ points }: { points: IcuForecast['points'] }) {
  return (
    <ol className="mt-4 flex gap-1 text-center text-[0.6875rem] tabular-nums min-[88rem]:gap-2 min-[88rem]:text-xs">
      {points.map(({ label, occupied, capacity }) => {
        const tight = isNearlyFull(occupied, capacity);
        return (
          <li key={label} className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-30 flex-col justify-end">
              <span className={`mb-1 font-medium ${tight ? 'text-orange-300' : 'text-ink-secondary'}`}>
                {strings.icuForecast.beds(formatCount(occupied), formatCount(capacity))}
              </span>
              {/* 80% of the box is a full ICU; the rest is room for the numbers above the bar. */}
              <div
                className={`rounded-t-sm bg-linear-to-b ${tight ? 'from-orange-400 to-orange-700' : 'from-teal-400 to-teal-900'}`}
                style={{ height: `${percentOf(occupied, capacity) * 0.8}%` }}
              />
            </div>
            <span className="mt-1.5 text-ink-secondary">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
