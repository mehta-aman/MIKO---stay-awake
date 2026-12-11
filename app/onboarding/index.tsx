import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import {
  MikoCaption,
  MikoCard,
  MikoHeading,
  MikoMascot,
  MikoText,
  MikoWordmark,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
} from '@/components';
import { useAppSessionStore } from '@/state/useAppSessionStore';

/** Onboarding Welcome screen introducing MIKO's non-judgmental awareness purpose. */
export default function OnboardingWelcomeScreen() {
  const router = useRouter();
  const authStatus = useAppSessionStore((state) => state.authStatus);
  const setOnboardingStep = useAppSessionStore((state) => state.setOnboardingStep);

  const handleStart = async () => {
    await setOnboardingStep('slides', 0);
    router.push('/onboarding/slides' as never);
  };

  return (
    <ScreenContainer testID="onboarding-welcome-screen">
      <View style={styles.hero}>
        <MikoMascot expression="friendly" size="lg" animated />
        <MikoWordmark size="lg" />
        <MikoText variant="label" tone="accent">
          Stay aware. Stay ahead.
        </MikoText>
      </View>

      <MikoCard tone="elevated" elevation="card">
        <View style={styles.cardBody}>
          <MikoHeading level="h1" align="center">
            Clear personal alcohol awareness
          </MikoHeading>
          <MikoText variant="body" tone="secondary" align="center">
            MIKO helps you understand what you drink, record your consumption thoughtfully, and
            review your personal patterns without judgment.
          </MikoText>
          <MikoCaption align="center">
            MIKO is an awareness and tracking product, never a medical diagnostic tool or a source
            of safe-drinking promises.
          </MikoCaption>
        </View>
      </MikoCard>

      <View style={styles.actions}>
        <PrimaryButton
          label="Get started"
          onPress={handleStart}
          fullWidth
          size="lg"
          testID="onboarding-welcome-continue"
        />
        {authStatus !== 'authenticated' ? (
          <SecondaryButton
            label="I already have an account"
            onPress={() => router.replace('/(auth)/sign-in' as never)}
            fullWidth
          />
        ) : null}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  cardBody: {
    gap: 12,
  },
  actions: {
    gap: 12,
    marginTop: 'auto',
  },
});
