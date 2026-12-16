import { MutationCache, QueryClient } from '@tanstack/react-query';

export function createQueryClient(retry = 1): QueryClient {
  const client: QueryClient = new QueryClient({
    // One retry: the default three keep the user waiting about 7 seconds before an error shows.
    defaultOptions: { queries: { retry } },
    mutationCache: new MutationCache({
      // One action can change several screens, so every successful one refreshes all data.
      onSuccess: () => client.invalidateQueries(),
    }),
  });
  return client;
}
