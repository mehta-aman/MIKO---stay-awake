import { StyleSheet, View, type ViewStyle } from 'react-native';

import { MikoMascot } from '../brand/MikoMascot';
import { SecondaryButton } from '../buttons/SecondaryButton';
import { MikoCard } from '../containers/MikoCard';
import { MikoHeading } from '../typography/MikoHeading';
import { MikoText } from '../typography/MikoText';
import { useMikoTheme } from '@/theme';

export interface ErrorStateProps {
  title?: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
  showMascot?: boolean;
  style?: ViewStyle;
}

/**
 * Non-judgmental error feedback card with optional retry action.
 */
export function ErrorState({
  title = 'Something did not load',
  message,
  retryLabel = 'Try again',
  onRetry,
  showMascot = true,
  style,
}: ErrorStateProps) {
  const { theme } = useMikoTheme();

  return (
    <MikoCard
      tone="default"
      elevation="soft"
      style={[styles.card, { borderColor: theme.colors.statusDanger.border }, style]}
    >
      <View style={[styles.inner, { gap: theme.spacing.sm }]}>
        {showMascot ? <MikoMascot expression="concerned" size="sm" /> : null}
        <MikoHeading level="h3" align="center">
          {title}
        </MikoHeading>
        <MikoText variant="bodySmall" tone="secondary" align="center">
          {message}
        </MikoText>
        {onRetry ? (
          <View style={styles.actionWrap}>
            <SecondaryButton label={retryLabel} onPress={onRetry} />
          </View>
        ) : null}
      </View>
    </MikoCard>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
  },
  inner: {
    alignItems: 'center',
  },
  actionWrap: {
    marginTop: 4,
  },
});
