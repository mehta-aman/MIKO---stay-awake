import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LoadingState, MikoMascot, MikoText, MikoWordmark } from '@/components';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import { mikoPalette } from '@/theme';

/**
 * MIKO Splash screen rendered on Warm Ivory while session & onboarding state restore.
 * Immediately routes to the explicit active access gate once bootstrap finishes.
 */
export default function SplashGateScreen() {
  const router = useRouter();
  const initialized = useAppSessionStore((state) => state.initialized);
  const authStatus = useAppSessionStore((state) => state.authStatus);
  const onboardingLoaded = useAppSessionStore((state) => state.onboardingLoaded);
  const getAccessGate = useAppSessionStore((state) => state.getAccessGate);

  useEffect(() => {
    if (!initialized || authStatus === 'loading' || !onboardingLoaded) {
      return;
    }
    const gate = getAccessGate();
    if (gate.route !== '/') {
      router.replace(gate.route as never);
    }
  }, [authStatus, getAccessGate, initialized, onboardingLoaded, router]);

  return (
    <SafeAreaView style={styles.container} testID="splash-screen">
      <View style={styles.center}>
        <MikoMascot expression="friendly" size="xl" animated />
        <MikoWordmark size="lg" />
        <MikoText variant="label" style={styles.tagline}>
          Stay aware. Stay ahead.
        </MikoText>
      </View>
      <LoadingState message="Restoring your session..." />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: mikoPalette.warmIvory,
    justifyContent: 'space-between',
    padding: 24,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  tagline: {
    color: mikoPalette.terracotta,
  },
});
