import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  ErrorState,
  MikoCard,
  MikoText,
  MikoTextInput,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
  TertiaryButton,
} from '@/components';
import { SupabaseConfigBanner } from '@/components/auth/SupabaseConfigBanner';
import { signUpSchema } from '@/domain/validation/auth';
import { signUpWithEmail } from '@/services/supabase';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import { navigateBackSafely } from '@/navigation/safeBack';

/** Account creation screen with Zod validation and email-verification routing. */
export default function SignUpScreen() {
  const router = useRouter();
  const applySession = useAppSessionStore((state) => state.applySession);
  const setPendingVerificationEmail = useAppSessionStore(
    (state) => state.setPendingVerificationEmail,
  );

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSignUp = async () => {
    setAuthError(null);
    const parsed = signUpSchema.safeParse({ email, password, confirmPassword });

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: flattened.email?.[0],
        password: flattened.password?.[0],
        confirmPassword: flattened.confirmPassword?.[0],
      });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    const result = await signUpWithEmail(parsed.data.email, parsed.data.password);
    setSubmitting(false);

    if (!result.ok) {
      setAuthError(result.message);
      return;
    }

    if (result.data.session) {
      await applySession(result.data.session);
    }

    if (result.data.requiresEmailVerification || !result.data.session) {
      setPendingVerificationEmail(parsed.data.email);
      router.replace('/(auth)/verify-email' as never);
      return;
    }

    const gate = useAppSessionStore.getState().getAccessGate();
    router.replace(gate.route as never);
  };

  return (
    <ScreenContainer testID="sign-up-screen">
      <ScreenHeader
        title="Create Account"
        subtitle="Stay aware. Stay ahead."
        onBack={() => navigateBackSafely(router, '/(auth)/sign-in')}
      />

      <SupabaseConfigBanner />

      {authError ? (
        <ErrorState title="Could not create account" message={authError} showMascot={false} />
      ) : null}

      <MikoCard>
        <View style={styles.form}>
          <MikoText variant="bodySmall" tone="secondary">
            Your consumption records will remain private and isolated to your account.
          </MikoText>

          <MikoTextInput
            label="Email address"
            required
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            errorText={fieldErrors.email}
            testID="sign-up-email-input"
          />

          <MikoTextInput
            label="Password"
            required
            value={password}
            onChangeText={setPassword}
            placeholder="At least 8 characters with letters & numbers"
            secureTextEntry
            autoCapitalize="none"
            textContentType="newPassword"
            errorText={fieldErrors.password}
            testID="sign-up-password-input"
          />

          <MikoTextInput
            label="Confirm password"
            required
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Re-enter your password"
            secureTextEntry
            autoCapitalize="none"
            textContentType="newPassword"
            errorText={fieldErrors.confirmPassword}
            testID="sign-up-confirm-input"
          />

          <PrimaryButton
            label="Create account"
            onPress={handleSignUp}
            loading={submitting}
            fullWidth
            size="lg"
            testID="sign-up-submit-button"
          />

          <View style={styles.footerRow}>
            <Link href="/(auth)/sign-in" asChild>
              <TertiaryButton label="Already have an account? Sign in" onPress={() => {}} />
            </Link>
          </View>
        </View>
      </MikoCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 14,
  },
  footerRow: {
    alignItems: 'center',
  },
});
