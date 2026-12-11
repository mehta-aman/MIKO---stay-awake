import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  ConfirmationDialog,
  MikoCaption,
  MikoCard,
  MikoHeading,
  MikoMascot,
  MikoText,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
  SecondaryButton,
  StatusBadge,
} from '@/components';
import { useAppSessionStore } from '@/state/useAppSessionStore';

/**
 * Minimal Phase 2 protected shell confirming auth, eligibility, and privacy consent gates passed.
 * Beverage catalogue, logging, calculation, and dashboard screens are deferred to Phases 3–5.
 */
export default function ProtectedHomeShellScreen() {
  const router = useRouter();
  const user = useAppSessionStore((state) => state.user);
  const onboarding = useAppSessionStore((state) => state.onboarding);
  const signOut = useAppSessionStore((state) => state.signOut);

  const [confirmSignOutVisible, setConfirmSignOutVisible] = useState(false);

  const handleConfirmSignOut = async () => {
    setConfirmSignOutVisible(false);
    await signOut();
    router.replace('/(auth)/sign-in' as never);
  };

  return (
    <ScreenContainer testID="protected-home-screen">
      <ScreenHeader title="MIKO Account Ready" subtitle="Phase 2 protected access verified" />

      <MikoCard tone="elevated" elevation="card">
        <View style={styles.hero}>
          <MikoMascot expression="happy" size="md" />
          <StatusBadge status="verified" label="All access gates passed" />
          <MikoHeading level="h2" align="center">
            Welcome{user?.email ? `, ${user.email}` : ''}
          </MikoHeading>
          <MikoText variant="bodySmall" tone="secondary" align="center">
            Authentication, jurisdiction eligibility, preferences, and privacy consent are active.
            Start a session to record consumption or explore verified beverages.
          </MikoText>
        </View>
      </MikoCard>

      <MikoCard>
        <View style={styles.details}>
          <MikoCaption>Locale: {onboarding.preferences.locale}</MikoCaption>
          <MikoCaption>
            Units: {onboarding.preferences.volumeUnit} / {onboarding.preferences.pureAlcoholUnit} /
            ABV %
          </MikoCaption>
          <MikoCaption>
            Jurisdiction: {onboarding.eligibilityResult?.countryCode ?? '-'} /{' '}
            {onboarding.eligibilityResult?.stateCode ?? '-'}
          </MikoCaption>
          <MikoCaption>
            Consent policy: {onboarding.consents.privacyPolicyVersion ?? 'Not recorded'}
          </MikoCaption>
        </View>
      </MikoCard>

      <View style={styles.actions}>
        <PrimaryButton
          label="Start Consumption Session"
          onPress={() => router.push('/(protected)/sessions/start' as never)}
          fullWidth
          testID="protected-start-session-button"
        />
        <SecondaryButton
          label="Session History"
          onPress={() => router.push('/(protected)/sessions' as never)}
          fullWidth
          testID="protected-session-history-button"
        />
        <SecondaryButton
          label="Explore Beverage Catalogue"
          onPress={() => router.push('/(protected)/explore' as never)}
          fullWidth
          testID="protected-explore-button"
        />
        <SecondaryButton
          label="Open Design System Showcase"
          onPress={() => router.push('/design-system' as never)}
          fullWidth
        />
        <SecondaryButton
          label="Sign out"
          onPress={() => setConfirmSignOutVisible(true)}
          fullWidth
          testID="protected-sign-out-button"
        />
      </View>

      <ConfirmationDialog
        visible={confirmSignOutVisible}
        title="Sign out of MIKO?"
        message="Your encrypted session will be removed from this device."
        confirmLabel="Sign out"
        onConfirm={handleConfirmSignOut}
        onCancel={() => setConfirmSignOutVisible(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: 10,
  },
  details: {
    gap: 6,
  },
  actions: {
    gap: 12,
  },
});
