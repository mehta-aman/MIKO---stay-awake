import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, type ViewStyle } from 'react-native';

import { TOUCH_TARGET_MIN_SIZE, useMikoTheme } from '@/theme';

export type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

export interface IconButtonProps {
  icon: IoniconName;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
  variant?: 'surface' | 'subtle' | 'accent';
  size?: number;
  disabled?: boolean;
  testID?: string;
  style?: ViewStyle;
}

/**
 * Circular accessible icon button enforcing minimum 44pt iOS touch target.
 */
export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  variant = 'surface',
  size = 20,
  disabled = false,
  testID,
  style,
}: IconButtonProps) {
  const { theme } = useMikoTheme();

  const backgroundColor =
    variant === 'accent'
      ? theme.colors.accentPrimary
      : variant === 'subtle'
        ? theme.colors.surfaceSubtle
        : theme.colors.surface;

  const iconColor = variant === 'accent' ? theme.colors.accentOnPrimary : theme.colors.textPrimary;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        {
          minWidth: TOUCH_TARGET_MIN_SIZE,
          minHeight: TOUCH_TARGET_MIN_SIZE,
          borderRadius: theme.radii.pill,
          backgroundColor,
          borderColor:
            variant === 'accent' ? theme.colors.accentPrimary : theme.colors.borderSubtle,
          borderWidth: 1,
          opacity: disabled ? 0.45 : pressed ? theme.motion.pressedOpacity : 1,
          transform: pressed && !disabled ? [{ scale: theme.motion.pressedScale }] : undefined,
        },
        style,
      ]}
    >
      <Ionicons name={icon} size={size} color={iconColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
});
