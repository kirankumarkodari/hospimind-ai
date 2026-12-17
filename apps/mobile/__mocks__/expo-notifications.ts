/**
 * The phone's notifications, for tests. Jest uses this file in place of the real library everywhere,
 * because the real one needs a phone.
 */
import { useSyncExternalStore } from 'react';

type Tap = { notification: { request: { content: { data?: Record<string, unknown> } } } };

let lastTap: Tap | null = null;
const listeners = new Set<() => void>();

function setLastTap(tap: Tap | null): void {
  lastTap = tap;
  for (const listener of listeners) listener();
}

/** Only in tests: acts as the user who taps an alert. */
export const tapAlert = (data?: Record<string, unknown>): void =>
  setLastTap({ notification: { request: { content: { data } } } });

export const useLastNotificationResponse = (): Tap | null =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => lastTap,
  );
export const clearLastNotificationResponse = (): void => setLastTap(null);

export const setNotificationChannelAsync = jest.fn(() => Promise.resolve(null));
export const requestPermissionsAsync = jest.fn(() => Promise.resolve({ granted: true }));
export const scheduleNotificationAsync = jest.fn(() => Promise.resolve('id'));

export const AndroidImportance = { HIGH: 6 } as const;
export const SchedulableTriggerInputTypes = { TIME_INTERVAL: 'timeInterval' } as const;
