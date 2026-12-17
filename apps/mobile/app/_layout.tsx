import '../global.css';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Sora_600SemiBold } from '@expo-google-fonts/sora/600SemiBold';
import { colors, radii } from '@hospimind/tokens';
import { ToastProvider } from '@hospimind/ui-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { connectApi } from '../src/apiMode';
import { queryClient, watchAppState } from '../src/queryClient';
import { MessageScreen } from '../src/screens/MessageScreen';
import { AlertTaps } from '../src/shell/AlertTaps';
import { strings } from '../src/strings';

/** Opening a sheet from a link still puts the tabs under it, so "back" has somewhere to go. */
export const unstable_settings = { anchor: '(tabs)' };

/** A panel that slides up. It opens at two thirds of the screen and can be dragged almost to the top. */
const SHEET = {
  presentation: 'formSheet' as const,
  sheetAllowedDetents: [0.67, 0.95],
  sheetCornerRadius: radii.xl,
  contentStyle: { backgroundColor: colors.bg.raised },
};

// Keeps the logo on screen until the fonts and the API are ready.
void SplashScreen.preventAutoHideAsync();

/** Expo Router shows this when a screen crashes. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return <MessageScreen message={strings.screenFailed} onRetry={() => void retry()} />;
}

export default function RootLayout() {
  const [api, setApi] = useState<'starting' | 'ready' | 'failed'>('starting');
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Sora_600SemiBold,
  });
  // Without its fonts the app still works, in the phone's own font.
  const started = api !== 'starting' && (fontsLoaded || fontError !== null);

  useEffect(() => {
    connectApi(() => void queryClient.invalidateQueries())
      .then(() => setApi('ready'))
      .catch((error: unknown) => {
        console.error(error);
        setApi('failed');
      });
    return watchAppState();
  }, []);

  useEffect(() => {
    if (started) void SplashScreen.hideAsync();
  }, [started]);

  if (!started) return null;
  if (api === 'failed') return <MessageScreen message={strings.startFailed} />;
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg.base } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="breakdown/[metric]" options={SHEET} />
          <Stack.Screen name="bed-plan" options={SHEET} />
          <Stack.Screen name="icu" options={SHEET} />
          <Stack.Screen name="claims" options={SHEET} />
          <Stack.Screen name="notifications" options={SHEET} />
        </Stack>
        {Platform.OS !== 'web' && <AlertTaps />}
      </ToastProvider>
    </QueryClientProvider>
  );
}
