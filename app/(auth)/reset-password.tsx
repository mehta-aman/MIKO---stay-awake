import { useRouter } from 'expo-router';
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
  SecondaryButton,
} from '@/components';
import { SupabaseConfigBanner } from '@/components/auth/SupabaseConfigBanner';
import { resetPasswordSchema } from '@/domain/validation/auth';
import { updateAccountPassword } from '@/services/supabase';
import { useAppSessionStore } from '@/state/useAppSessionStore';

/** Completes Supabase password recovery after opening a miko://auth/reset-password deep link. */
export default function ResetPasswordScreen() {
  const router = useRouter();
  const setPasswordRecoveryMode = useAppSessionStore((state) => state.setPasswordRecoveryMode);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    password?: string;
    confirmPassword?: string;
  }>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleUpdatePassword = async () => {
    setErrorMessage(null);
    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        password: flattened.password?.[0],
        confirmPassword: flattened.confirmPassword?.[0],
      });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    const result = await updateAccountPassword(parsed.data.password);
    setSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.message);
      return;
    }

    setPasswordRecoveryMode(false);
    const gate = useAppSessionStore.getState().getAccessGate();
    router.replace(gate.route as never);
  };

  return (
    <ScreenContainer testID="reset-password-screen">
      <ScreenHeader
        title="Reset Password"
        subtitle="Choose a strong new password for your account."
      />

      <SupabaseConfigBanner />

      {errorMessage ? (
        <ErrorState title="Could not update password" message={errorMessage} showMascot={false} />
      ) : null}

      <MikoCard>
        <View style={styles.form}>
          <MikoText variant="bodySmall" tone="secondary">
            Passwords require at least 8 characters including letters and numbers.
          </MikoText>

          <MikoTextInput
            label="New password"
            required
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            textContentType="newPassword"
            errorText={fieldErrors.password}
            testID="reset-password-input"
          />

          <MikoTextInput
            label="Confirm new password"
            required
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            autoCapitalize="none"
            textContentType="newPassword"
            errorText={fieldErrors.confirmPassword}
            testID="reset-password-confirm-input"
          />

          <PrimaryButton
            label="Save new password"
            onPress={handleUpdatePassword}
            loading={submitting}
            fullWidth
            size="lg"
            testID="reset-password-submit-button"
          />

          <SecondaryButton
            label="Cancel recovery"
            onPress={() => {
              setPasswordRecoveryMode(false);
              router.replace('/(auth)/sign-in' as never);
            }}
            fullWidth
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
