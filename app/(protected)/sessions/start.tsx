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
  MikoTextInput,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
  SecondaryButton,
} from '@/components';
import { useStartSession } from '@/hooks/useConsumption';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import { navigateBackSafely } from '@/navigation/safeBack';

/**
 * Start Session screen explaining drinking occasions in a warm, non-judgmental tone.
 */
export default function StartSessionScreen() {
  const router = useRouter();
  const user = useAppSessionStore((state) => state.user);
  const startSessionMutation = useStartSession(user?.id);

  const [title, setTitle] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleStart = async () => {
    setErrorMessage(null);
    if (!user?.id) {
      setErrorMessage('Authenticated session required to start a session.');
      return;
    }

    try {
      const { session } = await startSessionMutation.mutateAsync({
        title: title.trim() || undefined,
      });
      router.replace(`/(protected)/sessions/${session.id}` as never);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not start session.');
    }
  };

  return (
    <ScreenContainer testID="start-session-screen">
      <ScreenHeader
        title="Start Session"
        subtitle="Group drinks from one occasion"
        onBack={() => navigateBackSafely(router, '/(protected)/sessions')}
      />

      <MikoCard tone="elevated" elevation="card">
        <View style={styles.hero}>
          <MikoMascot expression="friendly" size="sm" />
          <MikoHeading level="h3" align="center">
            What is a drinking session?
          </MikoHeading>
          <MikoText variant="bodySmall" tone="secondary" align="center">
            A session groups individual beverages consumed during a single occasion—such as dinner,
            a celebration, or an evening out—so you can review total pure ethanol and estimated
            alcohol-derived energy accurately.
          </MikoText>
          <MikoCaption align="center">
            Sessions save locally offline right away and sync when your Supabase connection is
            active.
          </MikoCaption>
        </View>
      </MikoCard>

      {errorMessage ? (
        <ErrorState title="Could not start session" message={errorMessage} showMascot={false} />
      ) : null}

      <MikoCard>
        <View style={styles.form}>
          <MikoTextInput
            label="Occasion label (optional)"
            value={title}
            onChangeText={setTitle}
            placeholder="e.g., Friday dinner, Catch-up with friends"
            maxLength={120}
            helperText="Leave blank to use a date-based session label"
            testID="start-session-title-input"
          />

          <PrimaryButton
            label="Start session"
            onPress={handleStart}
            loading={startSessionMutation.isPending}
            fullWidth
            size="lg"
            testID="start-session-submit-button"
          />

          <SecondaryButton
            label="Cancel"
            onPress={() => navigateBackSafely(router, '/(protected)/sessions')}
            fullWidth
          />
        </View>
      </MikoCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: 10,
  },
  form: {
    gap: 14,
  },
});
