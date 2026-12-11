import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { FieldWrapper } from './FieldWrapper';
import { MikoHeading } from '../typography/MikoHeading';
import { MikoText } from '../typography/MikoText';
import { TOUCH_TARGET_MIN_SIZE, useMikoTheme } from '@/theme';

export interface SelectOption<T extends string = string> {
  label: string;
  value: T;
  description?: string;
}

export interface SelectFieldProps<T extends string = string> {
  label?: string;
  required?: boolean;
  placeholder?: string;
  value: T | null;
  options: readonly SelectOption<T>[];
  onSelect: (value: T) => void;
  helperText?: string;
  errorText?: string;
  accessibilityLabel?: string;
  testID?: string;
  containerStyle?: ViewStyle;
}

/**
 * Accessible picker field presenting options in an iOS-friendly bottom modal sheet.
 */
export function SelectField<T extends string = string>({
  label,
  required = false,
  placeholder = 'Select an option',
  value,
  options,
  onSelect,
  helperText,
  errorText,
  accessibilityLabel,
  testID,
  containerStyle,
}: SelectFieldProps<T>) {
  const { theme } = useMikoTheme();
  const [open, setOpen] = useState(false);

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <FieldWrapper
      label={label}
      required={required}
      helperText={helperText}
      errorText={errorText}
      style={containerStyle}
    >
      <Pressable
        testID={testID}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label ?? placeholder}
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [
          styles.trigger,
          {
            minHeight: TOUCH_TARGET_MIN_SIZE + 4,
            borderRadius: theme.radii.md,
            borderColor: errorText ? theme.colors.statusDanger.border : theme.colors.borderSubtle,
            backgroundColor: theme.colors.surface,
            paddingHorizontal: theme.spacing.md,
            opacity: pressed ? theme.motion.pressedOpacity : 1,
          },
        ]}
      >
        <MikoText
          tone={selectedOption ? 'primary' : 'secondary'}
          style={styles.triggerLabel}
          numberOfLines={1}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </MikoText>
        <Ionicons name="chevron-down" size={18} color={theme.colors.textSecondary} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          style={[styles.backdrop, { backgroundColor: theme.colors.overlayBackdrop }]}
          onPress={() => setOpen(false)}
          accessibilityLabel="Close selection sheet"
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.sheet,
              {
                backgroundColor: theme.colors.surface,
                borderTopLeftRadius: theme.radii.xxl,
                borderTopRightRadius: theme.radii.xxl,
                padding: theme.spacing.xl,
                gap: theme.spacing.md,
              },
            ]}
          >
            <View style={styles.sheetHeader}>
              <MikoHeading level="h3">{label ?? 'Choose an option'}</MikoHeading>
              <Pressable
                onPress={() => setOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={10}
                style={styles.closeIcon}
              >
                <Ionicons name="close" size={22} color={theme.colors.textPrimary} />
              </Pressable>
            </View>

            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              initialNumToRender={Math.max(options.length, 20)}
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onSelect(item.value);
                      setOpen(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    style={({ pressed }) => [
                      styles.optionRow,
                      {
                        minHeight: TOUCH_TARGET_MIN_SIZE + 4,
                        borderRadius: theme.radii.md,
                        backgroundColor: isSelected
                          ? theme.colors.accentMuted
                          : theme.colors.surfaceSubtle,
                        paddingHorizontal: theme.spacing.md,
                        paddingVertical: theme.spacing.sm,
                        marginBottom: theme.spacing.xs,
                        opacity: pressed ? theme.motion.pressedOpacity : 1,
                      },
                    ]}
                  >
                    <View style={styles.optionTextWrap}>
                      <MikoText variant="label" tone="primary">
                        {item.label}
                      </MikoText>
                      {item.description ? (
                        <MikoText variant="caption" tone="secondary">
                          {item.description}
                        </MikoText>
                      ) : null}
                    </View>
                    {isSelected ? (
                      <Ionicons name="checkmark-circle" size={20} color={theme.colors.accentText} />
                    ) : null}
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </FieldWrapper>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    gap: 12,
  },
  triggerLabel: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '65%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeIcon: {
    minWidth: TOUCH_TARGET_MIN_SIZE,
    minHeight: TOUCH_TARGET_MIN_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  optionTextWrap: {
    flex: 1,
    gap: 2,
  },
});
