import { useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';

import { FieldWrapper } from './FieldWrapper';
import { TOUCH_TARGET_MIN_SIZE, useMikoTheme } from '@/theme';

export interface MikoTextInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  required?: boolean;
  helperText?: string;
  errorText?: string;
  leftAccessory?: ReactNode;
  rightAccessory?: ReactNode;
  containerStyle?: ViewStyle;
  inputStyle?: TextInputProps['style'];
}

/**
 * Rounded MIKO text input with focus/error borders, accessible labels, and keyboard support.
 */
export function MikoTextInput({
  label,
  required = false,
  helperText,
  errorText,
  leftAccessory,
  rightAccessory,
  editable = true,
  accessibilityLabel,
  containerStyle,
  inputStyle,
  onFocus,
  onBlur,
  ...rest
}: MikoTextInputProps) {
  const { theme } = useMikoTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = errorText
    ? theme.colors.statusDanger.border
    : focused
      ? theme.colors.borderFocus
      : theme.colors.borderSubtle;

  return (
    <FieldWrapper
      label={label}
      required={required}
      helperText={helperText}
      errorText={errorText}
      style={containerStyle}
    >
      <View
        style={[
          styles.inputRow,
          {
            minHeight: TOUCH_TARGET_MIN_SIZE + 4,
            borderRadius: theme.radii.md,
            borderColor,
            backgroundColor: editable ? theme.colors.surface : theme.colors.surfaceSubtle,
            paddingHorizontal: theme.spacing.md,
            gap: theme.spacing.xs,
          },
        ]}
      >
        {leftAccessory ? <View>{leftAccessory}</View> : null}
        <TextInput
          editable={editable}
          accessibilityLabel={accessibilityLabel ?? label}
          placeholderTextColor={theme.colors.textSecondary}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            styles.input,
            {
              fontFamily: theme.typography.fonts.bodyRegular,
              fontSize: theme.typography.variants.body.fontSize,
              color: theme.colors.textPrimary,
            },
            inputStyle,
          ]}
          {...rest}
        />
        {rightAccessory ? <View>{rightAccessory}</View> : null}
      </View>
    </FieldWrapper>
  );
}

const styles = StyleSheet.create({
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
  },
});
