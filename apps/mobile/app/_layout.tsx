import '../global.css';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { connectApi } from '../src/apiMode';
import { createQueryClient, watchAppState } from '../src/queryClient';

const queryClient = createQueryClient();

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void connectApi(() => void queryClient.invalidateQueries()).then(() => setReady(true));
    return watchAppState();
  }, []);
  if (!ready) return null;
  return (
    <QueryClientProvider client={queryClient}>
      <Stack screenOptions={{ headerShown: false }} />
    </QueryClientProvider>
  );
}
