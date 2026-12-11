import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Linking from 'expo-linking';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAppSessionStore } from '@/state/useAppSessionStore';
import { ensureSplashPrevented, MikoThemeProvider, useMikoFonts, useMikoTheme } from '@/theme';

ensureSplashPrevented();

function RootNavigator() {
  const router = useRouter();
  const { isDark, theme, setMode } = useMikoTheme();
  const bootstrap = useAppSessionStore((state) => state.bootstrap);
  const processIncomingUrl = useAppSessionStore((state) => state.processIncomingUrl);
  const preferredThemeMode = useAppSessionStore((state) => state.onboarding.preferences.themeMode);
  const isPasswordRecoveryMode = useAppSessionStore((state) => state.isPasswordRecoveryMode);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    setMode(preferredThemeMode);
  }, [preferredThemeMode, setMode]);

  useEffect(() => {
    void Linking.getInitialURL().then((initialUrl) => {
      if (initialUrl) {
        void processIncomingUrl(initialUrl);
      }
    });

    const subscription = Linking.addEventListener('url', ({ url }) => {
      void processIncomingUrl(url);
    });

    return () => subscription.remove();
  }, [processIncomingUrl]);

  useEffect(() => {
    if (isPasswordRecoveryMode) {
      router.replace('/(auth)/reset-password' as never);
    }
  }, [isPasswordRecoveryMode, router]);

  const stackNode = (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    />
  );

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {Platform.OS === 'web' ? (
        <View
          style={{
            flex: 1,
            backgroundColor: theme.colors.background,
            alignItems: 'center',
          }}
        >
          <View style={{ flex: 1, width: '100%', maxWidth: 640 }}>{stackNode}</View>
        </View>
      ) : (
        stackNode
      )}
    </>
  );
}

/**
 * Root Expo Router layout: gates UI on font loading, wraps SafeArea, React Query,
 * Warm Ivory / Espresso ThemeProvider, and deep-link / session bootstrap.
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
