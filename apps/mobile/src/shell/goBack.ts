import { router } from 'expo-router';

/** Goes back to the screen before this one, or to Home when a link opened this one directly. */
export function goBack(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
