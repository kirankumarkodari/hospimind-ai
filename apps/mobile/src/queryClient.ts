import { focusManager, MutationCache, QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';

/** The same behaviour as the web app's query client. */
export function createQueryClient(retry = 1): QueryClient {
  const client: QueryClient = new QueryClient({
    defaultOptions: { queries: { retry, refetchInterval: 60_000 } },
    mutationCache: new MutationCache({
      // One action can change several screens, so every successful one refreshes all data. An action
      // that only reads says `meta: { readOnly: true }`.
      onSuccess: (_data, _variables, _context, mutation) =>
        mutation.meta?.readOnly ? undefined : client.invalidateQueries(),
    }),
  });
  return client;
}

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
