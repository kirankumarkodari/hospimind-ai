import { systemClock, type Clock } from '@hospimind/domain';
import { useEffect, useState } from 'react';

/** The only source of "now" in the phone app. */
export const clock: Clock = systemClock;

const MINUTE_MS = 60_000;

/** The current time. Redraws the component when the next minute starts. */
export function useNow(): Date {
  const [now, setNow] = useState(() => clock.now());
  useEffect(() => {
    const timer = setTimeout(() => setNow(clock.now()), MINUTE_MS - (now.getTime() % MINUTE_MS));
    return () => clearTimeout(timer);
  }, [now]);
  return now;
}
