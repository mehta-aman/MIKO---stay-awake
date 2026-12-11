import { StyleSheet, View, type ViewProps } from 'react-native';

import { useMikoTheme, type ShadowLevel } from '@/theme';

export type MikoCardTone = 'default' | 'elevated' | 'subtle' | 'accent';

export interface MikoCardProps extends ViewProps {
  tone?: MikoCardTone;
  elevation?: ShadowLevel;
  padded?: boolean;
}

/**
 * Rounded MIKO surface container with consistent borders and soft elevation.
 */
export function MikoCard({
  tone = 'default',
  elevation = 'soft',
  padded = true,
  style,
  children,
  ...rest
}: MikoCardProps) {
  const { theme } = useMikoTheme();

  const backgroundColorMap: Record<MikoCardTone, string> = {
    default: theme.colors.surface,
    elevated: theme.colors.surfaceElevated,
    subtle: theme.colors.surfaceSubtle,
    accent: theme.colors.accentMuted,
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: backgroundColorMap[tone],
          borderColor: tone === 'accent' ? theme.colors.accentPrimary : theme.colors.borderSubtle,
          borderRadius: theme.radii.lg,
          padding: padded ? theme.spacing.lg : 0,
        },
        theme.shadows[elevation],
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
});
