import { StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MikoTabItem, type MikoTabItemProps } from './MikoTabItem';
import { useMikoTheme } from '@/theme';

export interface MikoTabDefinition extends Omit<MikoTabItemProps, 'active' | 'onPress'> {
  key: string;
}

export interface MikoTabBarProps {
  items: readonly MikoTabDefinition[];
  activeKey: string;
  onSelect: (key: string) => void;
  includeSafeAreaBottom?: boolean;
  style?: ViewStyle;
}

/**
 * Reusable mobile-native bottom navigation bar with safe-area padding.
 */
export function MikoTabBar({
  items,
  activeKey,
  onSelect,
  includeSafeAreaBottom = true,
  style,
}: MikoTabBarProps) {
  const { theme } = useMikoTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.container,
        theme.shadows.card,
        {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.borderSubtle,
          paddingBottom: includeSafeAreaBottom
            ? Math.max(insets.bottom, theme.spacing.xs)
            : theme.spacing.xs,
          paddingTop: theme.spacing.xs,
          paddingHorizontal: theme.spacing.xs,
        },
        style,
      ]}
    >
      {items.map((item) => (
        <MikoTabItem
          key={item.key}
          label={item.label}
          icon={item.icon}
          activeIcon={item.activeIcon}
          isProminent={item.isProminent}
          accessibilityLabel={item.accessibilityLabel}
          testID={item.testID}
          active={item.key === activeKey}
          onPress={() => onSelect(item.key)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderTopWidth: 1,
  },
});
