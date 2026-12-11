import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  ErrorState,
  MikoCaption,
  MikoCard,
  MikoHeading,
  MikoMascot,
  MikoText,
  MikoTextInput,
  MikoWordmark,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  TertiaryButton,
} from '@/components';
import { SupabaseConfigBanner } from '@/components/auth/SupabaseConfigBanner';
import { signInSchema } from '@/domain/validation/auth';
import { signInWithEmail } from '@/services/supabase';
import { useAppSessionStore } from '@/state/useAppSessionStore';

/** Sign-in screen backed by Supabase Auth + Zod validation. */
export default function SignInScreen() {
  const router = useRouter();
  const applySession = useAppSessionStore((state) => state.applySession);
  const deepLinkError = useAppSessionStore((state) => state.deepLinkError);
  const clearDeepLinkError = useAppSessionStore((state) => state.clearDeepLinkError);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSignIn = async () => {
    clearDeepLinkError();
    setAuthError(null);
    const parsed = signInSchema.safeParse({ email, password });

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: flattened.email?.[0],
        password: flattened.password?.[0],
      });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    const result = await signInWithEmail(parsed.data.email, parsed.data.password);
    setSubmitting(false);

    if (!result.ok) {
      setAuthError(result.message);
      return;
    }

    await applySession(result.data.session);
    const gate = useAppSessionStore.getState().getAccessGate();
    router.replace(gate.route as never);
  };

  return (
    <ScreenContainer testID="sign-in-screen">
      <View style={styles.brandHeader}>
        <MikoMascot expression="friendly" size="sm" />
        <MikoWordmark size="md" />
        <MikoHeading level="h1" align="center">
          Welcome back
        </MikoHeading>
        <MikoText variant="bodySmall" tone="secondary" align="center">
          Sign in to continue your private alcohol awareness journey.
        </MikoText>
      </View>

      <SupabaseConfigBanner />

      {deepLinkError || authError ? (
        <ErrorState
          title="Unable to sign in"
          message={authError ?? deepLinkError ?? ''}
          showMascot={false}
        />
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
            textContentType="emailAddress"
            errorText={fieldErrors.email}
            testID="sign-in-email-input"
          />

          <MikoTextInput
            label="Password"
            required
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="password"
            textContentType="password"
            errorText={fieldErrors.password}
            testID="sign-in-password-input"
          />

          <PrimaryButton
            label="Sign in"
            onPress={handleSignIn}
            loading={submitting}
            fullWidth
            size="lg"
            testID="sign-in-submit-button"
          />

          <View style={styles.linksRow}>
            <Link href="/(auth)/forgot-password" asChild>
              <TertiaryButton label="Forgot password?" onPress={() => {}} />
            </Link>
            <Link href="/(auth)/sign-up" asChild>
              <TertiaryButton label="Create account" onPress={() => {}} />
            </Link>
          </View>
        </View>
      </MikoCard>

      <MikoCard tone="subtle" elevation="none">
        <View style={styles.previewBox}>
          <MikoCaption align="center">
            New to MIKO? Review the product overview before creating an account.
          </MikoCaption>
          <SecondaryButton
            label="View product introduction"
            onPress={() => router.push('/onboarding' as never)}
            fullWidth
          />
          {__DEV__ ? (
            <TertiaryButton
              label="View Development Progress & Screen Hub"
              onPress={() => router.push('/progress' as never)}
            />
          ) : null}
        </View>
      </MikoCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  brandHeader: {
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  form: {
    gap: 14,
  },
  linksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  previewBox: {
    gap: 10,
  },
});
