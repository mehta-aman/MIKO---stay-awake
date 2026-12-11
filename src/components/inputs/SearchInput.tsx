import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';

import { MikoTextInput, type MikoTextInputProps } from './MikoTextInput';
import { useMikoTheme } from '@/theme';

export interface SearchInputProps extends Omit<
  MikoTextInputProps,
  'leftAccessory' | 'rightAccessory'
> {
  value: string;
  onChangeText: (text: string) => void;
  onClear?: () => void;
}

/**
 * Rounded search bar with leading search icon and accessible clear button.
 */
export function SearchInput({
  value,
  onChangeText,
  onClear,
  placeholder = 'Search beverages or brands',
  accessibilityLabel = 'Search',
  ...rest
}: SearchInputProps) {
  const { theme } = useMikoTheme();

  const handleClear = () => {
    onChangeText('');
    onClear?.();
  };

  return (
    <MikoTextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      accessibilityLabel={accessibilityLabel}
      returnKeyType="search"
      autoCorrect={false}
      leftAccessory={
        <Ionicons name="search-outline" size={18} color={theme.colors.textSecondary} />
      }
      rightAccessory={
        value.length > 0 ? (
          <Pressable
            onPress={handleClear}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            style={styles.clearButton}
          >
            <Ionicons name="close-circle" size={20} color={theme.colors.textSecondary} />
          </Pressable>
        ) : undefined
      }
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  clearButton: {
    minWidth: 28,
    minHeight: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
