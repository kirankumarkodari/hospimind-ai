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
        mutator: { path: './src/http.ts', name: 'apiFetch' },
        query: { useQuery: true, useSuspenseQuery: false, signal: true },
      },
    },
  },
});
