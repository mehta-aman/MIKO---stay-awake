import { StyleSheet, View, type ViewStyle } from 'react-native';

import { MikoCaption } from '../typography/MikoCaption';
import { useMikoTheme, type StatusToken } from '@/theme';

export type StatusBadgeVariant = 'verified' | 'estimated' | 'missing' | 'attention';

export interface StatusBadgeProps {
  status: StatusBadgeVariant;
  label?: string;
  accessibilityLabel?: string;
  style?: ViewStyle;
}

const DEFAULT_STATUS_LABELS: Record<StatusBadgeVariant, string> = {
  verified: 'Verified',
  estimated: 'Estimated',
  missing: 'Missing data',
  attention: 'Attention',
};

/**
 * Semantic pill badge clearly distinguishing verified, estimated, and missing information.
 */
export function StatusBadge({ status, label, accessibilityLabel, style }: StatusBadgeProps) {
  const { theme } = useMikoTheme();

  const tokenMap: Record<StatusBadgeVariant, StatusToken> = {
    verified: theme.colors.statusVerified,
    estimated: theme.colors.statusEstimated,
    missing: theme.colors.statusMissing,
    attention: theme.colors.statusDanger,
  };

  const token = tokenMap[status];
  const resolvedText = label ?? DEFAULT_STATUS_LABELS[status];

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? `Status: ${resolvedText}`}
      style={[
        styles.badge,
        {
          backgroundColor: token.background,
          borderColor: token.border,
          borderRadius: theme.radii.pill,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xxs + 1,
        },
        style,
      ]}
    >
      <View style={[styles.dot, { backgroundColor: token.dot }]} />
      <MikoCaption
        style={{
          color: token.text,
          fontFamily: theme.typography.fonts.bodySemiBold,
        }}
      >
        {resolvedText}
      </MikoCaption>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: 1,
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
