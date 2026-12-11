import { ActivityIndicator, StyleSheet, View, type ViewStyle } from 'react-native';

import { MikoText } from '../typography/MikoText';
import { useMikoTheme } from '@/theme';

export interface LoadingStateProps {
  message?: string;
  size?: 'small' | 'large';
  style?: ViewStyle;
}

/**
 * Calm loading indicator styled with MIKO Terracotta and warm typography.
 */
export function LoadingState({ message = 'Loading...', size = 'large', style }: LoadingStateProps) {
  const { theme } = useMikoTheme();

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={message}
      style={[
        styles.container,
        {
          padding: theme.spacing.xl,
          gap: theme.spacing.sm,
        },
        style,
      ]}
    >
      <ActivityIndicator size={size} color={theme.colors.accentPrimary} />
      {message ? (
        <MikoText variant="bodySmall" tone="secondary" align="center">
          {message}
        </MikoText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
