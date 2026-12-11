import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import type { IoniconName } from '../buttons/IconButton';
import { MikoCaption } from '../typography/MikoCaption';
import { TOUCH_TARGET_MIN_SIZE, useMikoTheme } from '@/theme';

export interface MikoTabItemProps {
  label: string;
  icon: IoniconName;
  activeIcon?: IoniconName;
  active: boolean;
  onPress: () => void;
  isProminent?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

/**
 * Individual mobile-native bottom navigation item with prominent variant for the Log action.
 */
export function MikoTabItem({
  label,
  icon,
  activeIcon,
  active,
  onPress,
  isProminent = false,
  accessibilityLabel,
  testID,
}: MikoTabItemProps) {
  const { theme } = useMikoTheme();
  const iconName = active && activeIcon ? activeIcon : icon;

  if (isProminent) {
    return (
      <Pressable
        testID={testID}
        onPress={onPress}
        accessibilityRole="tab"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ selected: active }}
        style={({ pressed }) => [
          styles.item,
          {
            opacity: pressed ? theme.motion.pressedOpacity : 1,
            transform: pressed ? [{ scale: theme.motion.pressedScale }] : undefined,
          },
        ]}
      >
        <View
          style={[
            styles.prominentPill,
            theme.shadows.soft,
            {
              backgroundColor: theme.colors.accentPrimary,
              borderRadius: theme.radii.pill,
            },
          ]}
        >
          <Ionicons name={iconName} size={22} color={theme.colors.accentOnPrimary} />
        </View>
        <MikoCaption
          style={{
            color: theme.colors.accentText,
            fontFamily: theme.typography.fonts.bodyBold,
          }}
          numberOfLines={1}
        >
          {label}
        </MikoCaption>
      </Pressable>
    );
  }

  const color = active ? theme.colors.accentText : theme.colors.textSecondary;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.item,
        {
          minHeight: TOUCH_TARGET_MIN_SIZE,
          opacity: pressed ? theme.motion.pressedOpacity : 1,
        },
      ]}
    >
      <Ionicons name={iconName} size={21} color={color} />
      <MikoCaption
        style={{
          color,
          fontFamily: active ? theme.typography.fonts.bodyBold : theme.typography.fonts.bodyMedium,
        }}
        numberOfLines={1}
      >
        {label}
      </MikoCaption>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  prominentPill: {
    width: 48,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
