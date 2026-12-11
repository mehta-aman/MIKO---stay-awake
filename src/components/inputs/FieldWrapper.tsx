import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { MikoCaption } from '../typography/MikoCaption';
import { MikoLabel } from '../typography/MikoLabel';
import { useMikoTheme } from '@/theme';

export interface FieldWrapperProps {
  label?: string;
  required?: boolean;
  helperText?: string;
  errorText?: string;
  children: ReactNode;
  style?: ViewStyle;
}

/** Shared accessible label, helper text, and validation error wrapper for MIKO form fields. */
export function FieldWrapper({
  label,
  required = false,
  helperText,
  errorText,
  children,
  style,
}: FieldWrapperProps) {
  const { theme } = useMikoTheme();

  return (
    <View style={[styles.container, { gap: theme.spacing.xxs + 2 }, style]}>
      {label ? <MikoLabel required={required}>{label}</MikoLabel> : null}
      {children}
      {errorText ? (
        <MikoCaption tone="danger" accessibilityLiveRegion="polite">
          {errorText}
        </MikoCaption>
      ) : helperText ? (
        <MikoCaption tone="secondary">{helperText}</MikoCaption>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
});
