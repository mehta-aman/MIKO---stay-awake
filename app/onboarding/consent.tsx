import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  ErrorState,
  MikoCaption,
  MikoCard,
  MikoLabel,
  MikoText,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
} from '@/components';
import { CURRENT_PRIVACY_POLICY_VERSION } from '@/domain/models/onboarding';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import { TOUCH_TARGET_MIN_SIZE, useMikoTheme } from '@/theme';

interface ConsentToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
  required?: boolean;
  testID?: string;
}

function ConsentToggleRow({
  title,
  description,
  checked,
  onToggle,
  required = false,
  testID,
}: ConsentToggleRowProps) {
  const { theme } = useMikoTheme();

  return (
    <Pressable
      testID={testID}
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityState={{ checked }}
      style={({ pressed }) => [
        styles.toggleRow,
        {
          minHeight: TOUCH_TARGET_MIN_SIZE + 8,
          borderRadius: theme.radii.md,
          borderColor: checked ? theme.colors.accentPrimary : theme.colors.borderSubtle,
          backgroundColor: checked ? theme.colors.accentMuted : theme.colors.surfaceSubtle,
          padding: theme.spacing.md,
          opacity: pressed ? theme.motion.pressedOpacity : 1,
        },
      ]}
    >
      <View style={styles.toggleText}>
        <MikoLabel required={required}>{title}</MikoLabel>
        <MikoCaption tone="secondary">{description}</MikoCaption>
      </View>
      <Ionicons
        name={checked ? 'checkbox' : 'square-outline'}
        size={24}
        color={checked ? theme.colors.accentText : theme.colors.textSecondary}
      />
    </Pressable>
  );
}

/**
 * Explicit privacy disclosure and separate consent capture (required privacy vs optional alerts).
 */
export default function OnboardingConsentScreen() {
  const router = useRouter();
  const savedConsents = useAppSessionStore((state) => state.onboarding.consents);
  const saveConsents = useAppSessionStore((state) => state.saveConsents);

  const [privacyAccepted, setPrivacyAccepted] = useState(savedConsents.privacyPolicyAccepted);
  const [remindersOptIn, setRemindersOptIn] = useState(savedConsents.remindersOptIn);
  const [marketingOptIn, setMarketingOptIn] = useState(savedConsents.marketingOptIn);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleComplete = async () => {
    if (!privacyAccepted) {
      setErrorMessage('Please accept the MIKO Privacy Policy to continue.');
      return;
    }
    setErrorMessage(null);

    await saveConsents({
      privacyPolicyAccepted: true,
      remindersOptIn,
      marketingOptIn,
    });

    const gate = useAppSessionStore.getState().getAccessGate();
    router.replace(gate.route as never);
  };

  return (
    <ScreenContainer testID="onboarding-consent-screen">
      <ScreenHeader
        title="Privacy & Consent"
        subtitle={`Policy version ${CURRENT_PRIVACY_POLICY_VERSION}`}
        onBack={() => router.replace('/onboarding/preferences' as never)}
      />

      <MikoCard>
        <View style={styles.summary}>
          <StatusBadge status="verified" label="Your data stays private" />

          <View style={styles.infoBlock}>
            <MikoLabel>What information is collected</MikoLabel>
            <MikoText variant="bodySmall" tone="secondary">
              Account email, date of birth and jurisdiction eligibility result, unit/appearance
              preferences, consent timestamps, and consumption entries you choose to log.
            </MikoText>
          </View>

          <View style={styles.infoBlock}>
            <MikoLabel>Why it is collected</MikoLabel>
            <MikoText variant="bodySmall" tone="secondary">
              To confirm legal-age eligibility, calculate descriptive alcohol summaries, and keep
              your personal records synced across sessions.
            </MikoText>
          </View>

          <View style={styles.infoBlock}>
            <MikoLabel>How records are stored</MikoLabel>
            <MikoText variant="bodySmall" tone="secondary">
              Authentication tokens are encrypted in device SecureStore, drafts are cached locally
              in SQLite, and remote user records are isolated per user via Row Level Security.
            </MikoText>
          </View>

          <View style={styles.infoBlock}>
            <MikoLabel>Your access &amp; deletion rights</MikoLabel>
            <MikoText variant="bodySmall" tone="secondary">
              You can export your data or request complete account deletion directly from Profile
              &amp; Settings.
            </MikoText>
          </View>
        </View>
      </MikoCard>

      {errorMessage ? (
        <ErrorState title="Consent required" message={errorMessage} showMascot={false} />
      ) : null}

      <View style={styles.toggles}>
        <ConsentToggleRow
          required
          title="I accept the MIKO Privacy Policy"
          description={`Records explicit consent for policy ${CURRENT_PRIVACY_POLICY_VERSION} with timestamp.`}
          checked={privacyAccepted}
          onToggle={() => setPrivacyAccepted((prev) => !prev)}
          testID="consent-privacy-toggle"
        />

        <ConsentToggleRow
          title="Optional awareness reminders"
          description="Separate optional consent for gentle tracking reminders. You can change this anytime."
          checked={remindersOptIn}
          onToggle={() => setRemindersOptIn((prev) => !prev)}
          testID="consent-reminders-toggle"
        />

        <ConsentToggleRow
          title="Optional product updates & tips"
          description="Separate optional consent for occasional educational or product updates."
          checked={marketingOptIn}
          onToggle={() => setMarketingOptIn((prev) => !prev)}
          testID="consent-marketing-toggle"
        />
      </View>

      <PrimaryButton
        label="Complete setup"
        onPress={handleComplete}
        fullWidth
        size="lg"
        testID="consent-complete-button"
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  summary: {
    gap: 12,
  },
  infoBlock: {
    gap: 3,
  },
  toggles: {
    gap: 10,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    gap: 12,
  },
  toggleText: {
    flex: 1,
    gap: 2,
  },
});
