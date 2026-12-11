import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  ErrorState,
  MikoCaption,
  MikoCard,
  MikoText,
  MikoTextInput,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
} from '@/components';
import { SupabaseConfigBanner } from '@/components/auth/SupabaseConfigBanner';
import { forgotPasswordSchema } from '@/domain/validation/auth';
import { sendPasswordRecoveryEmail } from '@/services/supabase';
import { navigateBackSafely } from '@/navigation/safeBack';

/** Requests a Supabase password-recovery email targeting miko://auth/reset-password. */
export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [requestError, setRequestError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSendRecovery = async () => {
    setRequestError(null);
    setSent(false);
    const parsed = forgotPasswordSchema.safeParse({ email });

    if (!parsed.success) {
      setEmailError(parsed.error.flatten().fieldErrors.email?.[0]);
      return;
    }

    setEmailError(undefined);
    setSubmitting(true);
    const result = await sendPasswordRecoveryEmail(parsed.data.email);
    setSubmitting(false);

    if (!result.ok) {
      setRequestError(result.message);
      return;
    }

    setSent(true);
  };

  return (
    <ScreenContainer testID="forgot-password-screen">
      <ScreenHeader
        title="Password Recovery"
        subtitle="We will send a secure reset link to your email."
        onBack={() => navigateBackSafely(router, '/(auth)/sign-in')}
      />

      <SupabaseConfigBanner />

      {requestError ? (
        <ErrorState
          title="Could not send recovery email"
          message={requestError}
          showMascot={false}
        />
      ) : null}

      {sent ? (
        <MikoCard tone="accent" elevation="none">
          <MikoText variant="label" tone="accent">
            Recovery link sent
          </MikoText>
          <MikoCaption tone="primary">
            Open the link on this device to launch MIKO and choose a new password.
          </MikoCaption>
        </MikoCard>
      ) : null}

      <MikoCard>
        <View style={styles.form}>
          <MikoTextInput
            label="Email address"
            required
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            errorText={emailError}
            testID="forgot-password-email-input"
          />

          <PrimaryButton
            label="Send recovery link"
            onPress={handleSendRecovery}
            loading={submitting}
            fullWidth
            size="lg"
            testID="forgot-password-submit-button"
          />
        </View>
      </MikoCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 14,
  },
});
