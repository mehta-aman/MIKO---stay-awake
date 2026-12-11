import { Image, Text, View, type ViewStyle } from 'react-native';

import { mikoPalette, useMikoTheme } from '@/theme';
import { WORDMARK_ASSETS } from '@/theme/assets';

export type MikoWordmarkSize = 'sm' | 'md' | 'lg';

export interface MikoWordmarkProps {
  size?: MikoWordmarkSize;
  accessibilityLabel?: string;
  style?: ViewStyle;
}

const WORDMARK_DIMENSIONS: Record<
  MikoWordmarkSize,
  { fontSize: number; width: number; height: number }
> = {
  sm: { fontSize: 22, width: 88, height: 28 },
  md: { fontSize: 32, width: 128, height: 40 },
  lg: { fontSize: 42, width: 168, height: 52 },
};

/**
 * Renders the approved individual transparent MIKO wordmark artwork when provided,
 * falling back to rounded Fredoka typography with the signature Terracotta K accent.
 */
export function MikoWordmark({
  size = 'md',
  accessibilityLabel = 'MIKO',
  style,
}: MikoWordmarkProps) {
  const { isDark, theme } = useMikoTheme();
  const dims = WORDMARK_DIMENSIONS[size];
  const assetSource = isDark ? WORDMARK_ASSETS.darkSource : WORDMARK_ASSETS.lightSource;

  if (assetSource) {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        style={style}
      >
        <Image
          source={assetSource}
          style={{ width: dims.width, height: dims.height }}
          resizeMode="contain"
        />
      </View>
    );
  }

  return (
    <View accessible accessibilityRole="text" accessibilityLabel={accessibilityLabel} style={style}>
      <Text
        allowFontScaling
        style={{
          fontFamily: theme.typography.fonts.headingBold,
          fontSize: dims.fontSize,
          lineHeight: Math.round(dims.fontSize * 1.15),
          letterSpacing: 1.5,
          color: theme.colors.textPrimary,
        }}
      >
        MI<Text style={{ color: mikoPalette.terracotta }}>K</Text>O
      </Text>
    </View>
  );
}
