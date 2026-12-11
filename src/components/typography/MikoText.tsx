import { Text, type TextProps } from 'react-native';

import { useMikoTheme, type TypographyVariantName } from '@/theme';

export type MikoTextColorTone = 'primary' | 'secondary' | 'accent' | 'inverse' | 'danger';

export interface MikoTextProps extends TextProps {
  /** Semantic typography variant from MIKO's Fredoka + Nunito Sans scale. */
  variant?: TypographyVariantName;
  /** Semantic color tone resolved against the active light/dark theme. */
  tone?: MikoTextColorTone;
  /** Optional text alignment. */
  align?: 'left' | 'center' | 'right';
}

/**
 * Base MIKO typography primitive backed by Nunito Sans / Fredoka tokens and theme colors.
 */
export function MikoText({
  variant = 'body',
  tone = 'primary',
  align,
  style,
  allowFontScaling = true,
  children,
  ...rest
}: MikoTextProps) {
  const { theme } = useMikoTheme();
  const typeToken = theme.typography.variants[variant];

  const colorMap: Record<MikoTextColorTone, string> = {
    primary: theme.colors.textPrimary,
    secondary: theme.colors.textSecondary,
    accent: theme.colors.accentText,
    inverse: theme.colors.textInverse,
    danger: theme.colors.statusDanger.text,
  };

  return (
    <Text
      allowFontScaling={allowFontScaling}
      style={[
        {
          fontFamily: typeToken.fontFamily,
          fontSize: typeToken.fontSize,
          lineHeight: typeToken.lineHeight,
          letterSpacing: typeToken.letterSpacing,
          fontWeight: typeToken.fontWeight,
          color: colorMap[tone],
          textAlign: align,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}
