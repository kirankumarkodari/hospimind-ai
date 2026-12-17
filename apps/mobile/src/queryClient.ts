import { focusManager, MutationCache, QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';

/** Holds every API reply the screens use. Same behaviour as in the web app. */
export const queryClient: QueryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchInterval: 60_000 } },
  mutationCache: new MutationCache({
    // One action can change several screens, so every successful one refreshes all data. An action
    // that only reads says `meta: { readOnly: true }`.
    onSuccess: (_data, _variables, _context, mutation) =>
      mutation.meta?.readOnly ? undefined : queryClient.invalidateQueries(),
  }),
});

/**
 * Tells TanStack Query when the app is in front. A browser does this by itself, a phone does not.
 * It stops asking while the app is in the background, and asks again when the user comes back.
 */
export function watchAppState(): () => void {
  const subscription = AppState.addEventListener('change', (state) => {
    focusManager.setFocused(state === 'active');
  });
  return () => subscription.remove();
}
