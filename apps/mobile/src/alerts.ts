import type { Notification } from '@hospimind/contracts';
import {
  AndroidImportance,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { strings } from './strings';

const CHANNEL_ID = 'alerts';
/** Enough time to lock the phone. */
export const ALERT_DELAY_SECONDS = 10;

/**
 * Has the phone itself show an alert in a few seconds, also when the app is closed or the screen is
 * locked. It stands in for the hospital's server, which will send real alerts in the pilot.
 * Returns false when the user does not allow notifications.
 */
export async function scheduleAlert({ id, title, body, link }: Notification): Promise<boolean> {
  // Android sorts notifications into channels, and only a HIGH one pops up on the screen.
  // The channel comes first, because Android 13 does not ask for permission without one.
  await setNotificationChannelAsync(CHANNEL_ID, {
    name: strings.alerts.channel,
    importance: AndroidImportance.HIGH,
  });
  const { granted } = await requestPermissionsAsync();
  if (!granted) return false;

  await scheduleNotificationAsync({
    // Sending the same alert again replaces the first one.
    identifier: id,
    // `link` is not shown. AlertTaps.tsx reads it when the user taps the alert.
    content: { title, body, sound: true, data: { link } },
    trigger: {
      type: SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: ALERT_DELAY_SECONDS,
      channelId: CHANNEL_ID,
    },
  });
  return true;
}
