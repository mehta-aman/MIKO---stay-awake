import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ensureSplashPrevented, MikoThemeProvider, useMikoFonts, useMikoTheme } from '@/theme';

ensureSplashPrevented();

function RootNavigator() {
  const { isDark, theme } = useMikoTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      />
    </>
  );
}

/**
 * Root Expo Router layout: keeps splash visible until Fredoka & Nunito Sans fonts load,
 * then provides SafeArea, MIKO Warm Ivory/Espresso theme, and TanStack Query context.
 */
export default function RootLayout() {
  const { isReady } = useMikoFonts();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 60_000,
          },
        },
      }),
  );

  if (!isReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <MikoThemeProvider initialMode="light">
          <RootNavigator />
        </MikoThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
