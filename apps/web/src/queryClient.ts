import { MutationCache, QueryClient } from '@tanstack/react-query';

export function createQueryClient(retry = 1): QueryClient {
  const client: QueryClient = new QueryClient({
    // One retry: the default three keep the user waiting about 7 seconds before an error shows.
    // Every minute the open screen asks again, so its forecasts keep up with the clock.
    defaultOptions: { queries: { retry, refetchInterval: 60_000 } },
    mutationCache: new MutationCache({
      // One action can change several screens, so every successful one refreshes all data. An action
      // that only reads says `meta: { readOnly: true }`, so its result is not held up by that.
      onSuccess: (_data, _variables, _context, mutation) =>
        mutation.meta?.readOnly ? undefined : client.invalidateQueries(),
    }),
  });
  return client;
}
