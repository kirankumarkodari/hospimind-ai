import { clearLastNotificationResponse, useLastNotificationResponse } from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { routeFor } from '../routeFor';

/**
 * Opens the right screen when the user taps an alert, also when that tap started the app.
 * Draws nothing. Not for the browser preview, where notifications do not exist.
 */
export function AlertTaps() {
  const tap = useLastNotificationResponse();
  useEffect(() => {
    if (!tap) return;
    // The phone remembers the last tap. Without this, reloading the app would open the screen again.
    clearLastNotificationResponse();
    const link = tap.notification.request.content.data?.link;
    const route = typeof link === 'string' ? routeFor(link) : undefined;
    // Not `push`, which would put a second copy on top when that screen is already open.
    if (route) router.navigate(route);
  }, [tap]);
  return null;
}
