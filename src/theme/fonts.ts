import {
  Fredoka_400Regular,
  Fredoka_500Medium,
  Fredoka_600SemiBold,
  Fredoka_700Bold,
} from '@expo-google-fonts/fredoka';
import {
  NunitoSans_400Regular,
  NunitoSans_500Medium,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
} from '@expo-google-fonts/nunito-sans';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

export const MIKO_FONT_ASSETS = {
  Fredoka_400Regular,
  Fredoka_500Medium,
  Fredoka_600SemiBold,
  Fredoka_700Bold,
  NunitoSans_400Regular,
  NunitoSans_500Medium,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
} as const;

let splashAutoHidePrevented = false;

/**
 * Prevents the native splash screen from auto-hiding before MIKO brand fonts are loaded.
 * Safe to call repeatedly or in Jest environments where native splash APIs may be absent.
 */
export function ensureSplashPrevented(): void {
  if (splashAutoHidePrevented) {
    return;
  }
  splashAutoHidePrevented = true;
  if (typeof SplashScreen.preventAutoHideAsync === 'function') {
    SplashScreen.preventAutoHideAsync().catch(() => {
      // Ignore in test/headless runtimes without a native splash screen controller.
    });
  }
}

export interface FontLoadingState {
  fontsLoaded: boolean;
  fontError: Error | null;
  isReady: boolean;
}

/**
 * Loads Fredoka and Nunito Sans fonts and hides the splash screen once font loading settles.
 */
export function useMikoFonts(): FontLoadingState {
  const [fontsLoaded, fontError] = useFonts(MIKO_FONT_ASSETS);
  const isReady = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (isReady && typeof SplashScreen.hideAsync === 'function') {
      SplashScreen.hideAsync().catch(() => {
        // Ignore in test/headless runtimes without a native splash screen controller.
      });
    }
  }, [isReady]);

  return {
    fontsLoaded,
    fontError,
    isReady,
  };
}
