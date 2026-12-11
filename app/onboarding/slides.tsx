import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import {
  MikoCaption,
  MikoCard,
  MikoHeading,
  MikoMascot,
  MikoText,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
  SecondaryButton,
} from '@/components';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import { useMikoTheme } from '@/theme';
import type { MascotExpression } from '@/theme/assets';

interface IntroSlide {
  title: string;
  body: string;
  expression: MascotExpression;
}

const INTRO_SLIDES: readonly IntroSlide[] = [
  {
    title: 'Understand what you drink.',
    body: 'See verified ABV, serving volumes, and transparent distinctions between verified facts, estimates, and missing details.',
    expression: 'curious',
  },
  {
    title: 'Record your consumption.',
    body: 'Keep an accurate personal record of drinks and occasions stored privately for your eyes only.',
    expression: 'observant',
  },
  {
    title: 'Understand your personal patterns.',
    body: 'Review descriptive daily, weekly, and monthly summaries at your own pace—without lectures or safe-limit claims.',
    expression: 'thinking',
  },
];

/** Three-step introduction slides persisting progress locally across restarts. */
export default function OnboardingSlidesScreen() {
  const router = useRouter();
  const { theme } = useMikoTheme();
  const authStatus = useAppSessionStore((state) => state.authStatus);
  const storedSlideIndex = useAppSessionStore((state) => state.onboarding.slideIndex);
  const setOnboardingStep = useAppSessionStore((state) => state.setOnboardingStep);

  const slideIndex = Math.min(Math.max(storedSlideIndex, 0), INTRO_SLIDES.length - 1);
  const currentSlide = INTRO_SLIDES[slideIndex] ?? INTRO_SLIDES[0]!;

  const handleNext = async () => {
    if (slideIndex < INTRO_SLIDES.length - 1) {
      await setOnboardingStep('slides', slideIndex + 1);
      return;
    }

    if (authStatus !== 'authenticated') {
      await setOnboardingStep('eligibility', slideIndex);
      router.replace('/(auth)/sign-up' as never);
      return;
    }

    await setOnboardingStep('eligibility', slideIndex);
    router.replace('/onboarding/eligibility' as never);
  };

  const handlePrevious = async () => {
    if (slideIndex > 0) {
      await setOnboardingStep('slides', slideIndex - 1);
      return;
    }
    await setOnboardingStep('welcome', 0);
    router.replace('/onboarding' as never);
  };

  return (
    <ScreenContainer testID="onboarding-slides-screen">
      <ScreenHeader
        title="How MIKO Works"
        subtitle={`Step ${slideIndex + 1} of ${INTRO_SLIDES.length}`}
        onBack={handlePrevious}
      />

      <MikoCard tone="elevated" elevation="card">
        <View style={styles.slideCard}>
          <MikoMascot expression={currentSlide.expression} size="lg" />
          <MikoHeading level="h1" align="center">
            {currentSlide.title}
          </MikoHeading>
          <MikoText variant="body" tone="secondary" align="center">
            {currentSlide.body}
          </MikoText>
        </View>
      </MikoCard>

      <View style={styles.dotsRow} accessibilityLabel={`Slide ${slideIndex + 1} of 3`}>
        {INTRO_SLIDES.map((slide, idx) => (
          <View
            key={slide.title}
            style={[
              styles.dot,
              {
                backgroundColor:
                  idx === slideIndex ? theme.colors.accentPrimary : theme.colors.borderStrong,
                width: idx === slideIndex ? 24 : 8,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          label={slideIndex < INTRO_SLIDES.length - 1 ? 'Continue' : 'Continue to eligibility'}
          onPress={handleNext}
          fullWidth
          size="lg"
          testID="onboarding-slides-next"
        />
        <SecondaryButton label="Back" onPress={handlePrevious} fullWidth />
        <MikoCaption align="center">
          MIKO does not calculate safe drinking allowances or make medical predictions.
        </MikoCaption>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  slideCard: {
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  actions: {
    gap: 10,
    marginTop: 'auto',
  },
});
