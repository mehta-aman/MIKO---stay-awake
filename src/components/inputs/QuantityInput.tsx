import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, TextInput, View, type ViewStyle } from 'react-native';

import { FieldWrapper } from './FieldWrapper';
import { MikoText } from '../typography/MikoText';
import { TOUCH_TARGET_MIN_SIZE, useMikoTheme } from '@/theme';

export interface QuantityInputProps {
  label?: string;
  value: string;
  onChangeText: (value: string) => void;
  unit?: string;
  step?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  helperText?: string;
  errorText?: string;
  accessibilityLabel?: string;
  testID?: string;
  containerStyle?: ViewStyle;
}

/**
 * Numeric quantity field with accessible stepper buttons and optional unit label (e.g. ml, %).
 */
export function QuantityInput({
  label,
  value,
  onChangeText,
  unit,
  step = 1,
  min = 0,
  max,
  placeholder = '0',
  helperText,
  errorText,
  accessibilityLabel,
  testID,
  containerStyle,
}: QuantityInputProps) {
  const { theme } = useMikoTheme();

  const adjustValue = (delta: number) => {
    const parsed = Number.parseFloat(value);
    const current = Number.isFinite(parsed) ? parsed : 0;
    let next = Math.round((current + delta) * 100) / 100;
    if (next < min) {
      next = min;
    }
    if (max !== undefined && next > max) {
      next = max;
    }
    onChangeText(String(next));
  };

  const borderColor = errorText ? theme.colors.statusDanger.border : theme.colors.borderSubtle;

  return (
    <FieldWrapper
      label={label}
      helperText={helperText}
      errorText={errorText}
      style={containerStyle}
    >
      <View
        style={[
          styles.container,
          {
            minHeight: TOUCH_TARGET_MIN_SIZE + 4,
            borderRadius: theme.radii.md,
            borderColor,
            backgroundColor: theme.colors.surface,
            paddingHorizontal: theme.spacing.xs,
          },
        ]}
      >
        <Pressable
          onPress={() => adjustValue(-step)}
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label ?? 'quantity'}`}
          style={({ pressed }) => [
            styles.stepper,
            {
              borderRadius: theme.radii.sm,
              backgroundColor: theme.colors.surfaceSubtle,
              opacity: pressed ? theme.motion.pressedOpacity : 1,
            },
          ]}
        >
          <Ionicons name="remove" size={18} color={theme.colors.textPrimary} />
        </Pressable>

        <View style={styles.inputWrap}>
          <TextInput
            testID={testID}
            value={value}
            onChangeText={onChangeText}
            keyboardType="decimal-pad"
            placeholder={placeholder}
            placeholderTextColor={theme.colors.textSecondary}
            accessibilityLabel={accessibilityLabel ?? label ?? 'Quantity'}
            style={[
              styles.input,
              {
                fontFamily: theme.typography.fonts.bodySemiBold,
                fontSize: theme.typography.variants.bodyLarge.fontSize,
                color: theme.colors.textPrimary,
              },
            ]}
          />
          {unit ? (
            <MikoText variant="label" tone="secondary">
              {unit}
            </MikoText>
          ) : null}
        </View>

        <Pressable
          onPress={() => adjustValue(step)}
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label ?? 'quantity'}`}
          style={({ pressed }) => [
            styles.stepper,
            {
              borderRadius: theme.radii.sm,
              backgroundColor: theme.colors.surfaceSubtle,
              opacity: pressed ? theme.motion.pressedOpacity : 1,
            },
          ]}
        >
          <Ionicons name="add" size={18} color={theme.colors.textPrimary} />
        </Pressable>
      </View>
    </FieldWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    gap: 8,
  },
  stepper: {
    width: TOUCH_TARGET_MIN_SIZE,
    height: TOUCH_TARGET_MIN_SIZE - 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  input: {
    minWidth: 48,
    textAlign: 'center',
    paddingVertical: 8,
  },
});
