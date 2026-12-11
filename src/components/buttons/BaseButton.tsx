import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

import { MikoText } from '../typography/MikoText';
import { mikoPalette, TOUCH_TARGET_MIN_SIZE, useMikoTheme, type MikoTheme } from '@/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary';
export type ButtonSize = 'md' | 'lg';
export type ButtonTone = 'default' | 'destructive';

export interface MikoButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  size?: ButtonSize;
  tone?: ButtonTone;
  leftAccessory?: ReactNode;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  style?: ViewStyle;
}

interface InternalBaseButtonProps extends MikoButtonProps {
  variant: ButtonVariant;
}

function getButtonColors(
  theme: MikoTheme,
  variant: ButtonVariant,
  tone: ButtonTone,
  isDark: boolean,
) {
  if (tone === 'destructive') {
    if (variant === 'primary') {
      return {
        backgroundColor: theme.colors.statusDanger.text,
        borderColor: theme.colors.statusDanger.text,
        textColor: isDark ? mikoPalette.espresso : mikoPalette.white,
      };
    }
    return {
      backgroundColor: variant === 'secondary' ? theme.colors.surface : 'transparent',
      borderColor: variant === 'secondary' ? theme.colors.statusDanger.border : 'transparent',
      textColor: theme.colors.statusDanger.text,
    };
  }

  switch (variant) {
    case 'primary':
      return {
        backgroundColor: theme.colors.accentPrimary,
        borderColor: theme.colors.accentPrimary,
        textColor: theme.colors.accentOnPrimary,
      };
    case 'secondary':
      return {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.borderStrong,
        textColor: theme.colors.textPrimary,
      };
    case 'tertiary':
      return {
        backgroundColor: 'transparent',
        borderColor: 'transparent',
        textColor: theme.colors.accentText,
      };
  }
}

/** Shared button implementation backing PrimaryButton, SecondaryButton, and TertiaryButton. */
export function BaseButton({
  variant,
  label,
  onPress,
  disabled = false,
  loading = false,
  fullWidth = false,
  size = 'md',
  tone = 'default',
  leftAccessory,
  accessibilityLabel,
  accessibilityHint,
  testID,
  style,
}: InternalBaseButtonProps) {
  const { isDark, theme } = useMikoTheme();
  const colors = getButtonColors(theme, variant, tone, isDark);
  const isDisabled = disabled || loading;

  const minHeight = size === 'lg' ? 52 : TOUCH_TARGET_MIN_SIZE;
  const horizontalPadding = variant === 'tertiary' ? theme.spacing.sm : theme.spacing.lg;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight,
          paddingHorizontal: horizontalPadding,
          paddingVertical: theme.spacing.sm,
          borderRadius: theme.radii.pill,
          backgroundColor: colors.backgroundColor,
          borderColor: colors.borderColor,
          borderWidth: variant === 'secondary' ? 1.5 : variant === 'primary' ? 1 : 0,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          opacity: isDisabled ? 0.5 : pressed ? theme.motion.pressedOpacity : 1,
          transform: pressed && !isDisabled ? [{ scale: theme.motion.pressedScale }] : undefined,
        },
        variant === 'primary' ? theme.shadows.soft : undefined,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.textColor} accessibilityLabel="Loading" />
      ) : (
        <View style={styles.content}>
          {leftAccessory ? <View style={styles.accessory}>{leftAccessory}</View> : null}
          <MikoText
            variant="label"
            style={{
              color: colors.textColor,
              fontSize: size === 'lg' ? 16 : 15,
              fontFamily: theme.typography.fonts.bodyBold,
            }}
          >
            {label}
          </MikoText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accessory: {
    marginRight: 8,
  },
});
