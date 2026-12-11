import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  ErrorState,
  MikoCaption,
  MikoCard,
  MikoHeading,
  MikoMascot,
  MikoText,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  StatusBadge,
  TertiaryButton,
} from '@/components';
import { SupabaseConfigBanner } from '@/components/auth/SupabaseConfigBanner';
import { resendVerificationEmail, restoreAuthSession } from '@/services/supabase';
import { useAppSessionStore } from '@/state/useAppSessionStore';

/** Blocks onboarding/app access until email verification succeeds when required. */
export default function VerifyEmailScreen() {
  const router = useRouter();
  const user = useAppSessionStore((state) => state.user);
  const pendingEmail = useAppSessionStore((state) => state.pendingVerificationEmail);
  const applySession = useAppSessionStore((state) => state.applySession);
  const signOut = useAppSessionStore((state) => state.signOut);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const targetEmail = user?.email ?? pendingEmail ?? '';

  const handleResend = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    if (!targetEmail) {
      setErrorMessage('No email address is available to resend verification.');
      return;
    }
    setBusy(true);
    const result = await resendVerificationEmail(targetEmail);
    setBusy(false);

    if (!result.ok) {
      setErrorMessage(result.message);
      return;
    }
    setStatusMessage('Verification email sent. Check your inbox and open the MIKO link.');
  };

  const handleCheckStatus = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setBusy(true);
    const restored = await restoreAuthSession();
    setBusy(false);

    if (!restored.ok) {
      setErrorMessage(restored.message);
      return;
    }

    await applySession(restored.data.session);
    const gate = useAppSessionStore.getState().getAccessGate();
    if (gate.gate !== 'email_unverified') {
      router.replace(gate.route as never);
      return;
    }
    setStatusMessage('Email verification is still pending.');
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/(auth)/sign-in' as never);
  };

  return (
    <ScreenContainer testID="verify-email-screen">
      <View style={styles.header}>
        <MikoMascot expression="observant" size="md" />
        <StatusBadge status="attention" label="Email verification required" />
        <MikoHeading level="h1" align="center">
          Verify your email
        </MikoHeading>
        <MikoText variant="bodySmall" tone="secondary" align="center">
          {targetEmail
            ? `Open the verification link sent to ${targetEmail} to continue.`
            : 'Open the verification link sent to your email address to continue.'}
        </MikoText>
      </View>

      <SupabaseConfigBanner />

      {errorMessage ? (
        <ErrorState title="Verification check failed" message={errorMessage} showMascot={false} />
      ) : null}

      {statusMessage ? (
        <MikoCard tone="accent" elevation="none">
          <MikoCaption tone="primary">{statusMessage}</MikoCaption>
        </MikoCard>
      ) : null}

      <MikoCard>
        <View style={styles.actions}>
          <PrimaryButton
            label="I have verified my email"
            onPress={handleCheckStatus}
            loading={busy}
            fullWidth
          />
          <SecondaryButton
            label="Resend verification email"
            onPress={handleResend}
            disabled={busy}
            fullWidth
          />
          <TertiaryButton label="Back to Sign In" onPress={handleSignOut} />
        </View>
      </MikoCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  actions: {
    gap: 12,
    alignItems: 'center',
  },
});
