import { Redirect, Stack } from 'expo-router';

import { useAppSessionStore } from '@/state/useAppSessionStore';
import { useMikoTheme } from '@/theme';

/**
 * Protects all authenticated + onboarded routes.
 * Blocks access until auth, email verification, eligibility, and privacy consent pass.
 */
export default function ProtectedLayout() {
  const { theme } = useMikoTheme();
  const initialized = useAppSessionStore((state) => state.initialized);
  const authStatus = useAppSessionStore((state) => state.authStatus);
  const emailVerified = useAppSessionStore((state) => state.emailVerified);
  const isPasswordRecoveryMode = useAppSessionStore((state) => state.isPasswordRecoveryMode);
  const onboardingLoaded = useAppSessionStore((state) => state.onboardingLoaded);
  const onboarding = useAppSessionStore((state) => state.onboarding);
  const getAccessGate = useAppSessionStore((state) => state.getAccessGate);

  // Depend on reactive store slices so gate re-evaluates whenever auth/onboarding changes.
  void authStatus;
  void emailVerified;
  void isPasswordRecoveryMode;
  void onboardingLoaded;
  void onboarding;

  if (!initialized) {
    return <Redirect href="/" />;
  }

  const gate = getAccessGate();
  if (gate.gate !== 'fully_onboarded') {
    return <Redirect href={gate.route as never} />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    />
  );
}
