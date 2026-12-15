import { defineConfig } from 'orval';

export default defineConfig({
  hospimind: {
    input: { target: './openapi.yaml' },
    output: {
      mode: 'tags-split',
      target: './src/generated/endpoints',
      schemas: './src/generated/model',
      client: 'react-query',
      httpClient: 'fetch',
      clean: true,
      prettier: false,
      override: {
        // Hooks return the body itself; apiFetch throws ApiError for every non-2xx response.
        fetch: { includeHttpResponseReturnType: false },
        mutator: { path: './src/http.ts', name: 'apiFetch' },
        query: { useQuery: true, useSuspenseQuery: false, signal: true },
      },
    },
  },
});
