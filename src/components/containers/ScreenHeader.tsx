import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { IconButton } from '../buttons/IconButton';
import { MikoCaption } from '../typography/MikoCaption';
import { MikoHeading } from '../typography/MikoHeading';
import { useMikoTheme } from '@/theme';

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backAccessibilityLabel?: string;
  rightAction?: ReactNode;
  style?: ViewStyle;
}

/**
 * Mobile-first screen header with optional back button, Fredoka title, and trailing slot.
 */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  backAccessibilityLabel = 'Go back',
  rightAction,
  style,
}: ScreenHeaderProps) {
  const { theme } = useMikoTheme();

  return (
    <View style={[styles.container, { gap: theme.spacing.sm }, style]}>
      {onBack ? (
        <IconButton
          icon="chevron-back"
          onPress={onBack}
          accessibilityLabel={backAccessibilityLabel}
          variant="subtle"
        />
      ) : null}
      <View style={styles.titleBlock}>
        <MikoHeading level="h1">{title}</MikoHeading>
        {subtitle ? <MikoCaption>{subtitle}</MikoCaption> : null}
      </View>
      {rightAction ? <View>{rightAction}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
});
