import { StyleSheet, View, type ViewStyle } from 'react-native';

import { MikoMascot } from '../brand/MikoMascot';
import { PrimaryButton } from '../buttons/PrimaryButton';
import { MikoCard } from '../containers/MikoCard';
import { MikoHeading } from '../typography/MikoHeading';
import { MikoText } from '../typography/MikoText';
import { useMikoTheme } from '@/theme';
import type { MascotExpression } from '@/theme/assets';

export interface EmptyStateProps {
  title: string;
  description: string;
  mascotExpression?: MascotExpression;
  showMascot?: boolean;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}

/**
 * Warm empty-state card pairing MIKO mascot guidance with an optional primary CTA.
 */
export function EmptyState({
  title,
  description,
  mascotExpression = 'curious',
  showMascot = true,
  actionLabel,
  onAction,
  style,
}: EmptyStateProps) {
  const { theme } = useMikoTheme();

  return (
    <MikoCard tone="subtle" elevation="none" style={[styles.card, style]}>
      <View style={[styles.inner, { gap: theme.spacing.sm }]}>
        {showMascot ? <MikoMascot expression={mascotExpression} size="md" /> : null}
        <MikoHeading level="h3" align="center">
          {title}
        </MikoHeading>
        <MikoText variant="bodySmall" tone="secondary" align="center">
          {description}
        </MikoText>
        {actionLabel && onAction ? (
          <View style={styles.actionWrap}>
            <PrimaryButton label={actionLabel} onPress={onAction} />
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
    paddingVertical: 8,
  },
  actionWrap: {
    marginTop: 4,
  },
});
