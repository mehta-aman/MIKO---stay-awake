import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Approved MIKO Primitive Brand Palette.
 * Do not alter these six core hex values.
 */
export const mikoPalette = {
  espresso: '#29251F',
  warmIvory: '#F5F0E6',
  terracotta: '#BD8058',
  sandstone: '#B8A68B',
  sage: '#788477',
  white: '#FFFFFF',
} as const;

/**
 * Harmonized tonal derivations from the approved palette to guarantee WCAG AA contrast
 * across light/dark surfaces, inset badges, and subtle dividers.
 */
export const mikoTones = {
  espressoSoft: '#353028',
  espressoElevated: '#413B32',
  espressoBorder: '#524B40',
  ivoryInset: '#EDE5D6',
  ivoryCardElevated: '#FFFDF9',
  ivoryBorder: '#DFD5C4',
  mutedInkLight: '#5C5449',
  mutedInkDark: '#CFC4B2',
  terracottaDeep: '#8D5734',
  terracottaTintLight: '#F4E5DA',
  terracottaTintDark: '#4B3527',
  sageDeep: '#525D51',
  sageTintLight: '#E6ECE5',
  sageTintDark: '#30392F',
  sandstoneTintLight: '#EFE9DE',
  sandstoneTintDark: '#3E382F',
  dangerLight: '#9F3E30',
  dangerTintLight: '#F7E4E0',
  dangerDark: '#E69A8E',
  dangerTintDark: '#4D2C27',
} as const;

export type ThemeMode = 'light' | 'dark';

export interface StatusToken {
  background: string;
  border: string;
  text: string;
  dot: string;
}

export interface SemanticThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textInverse: string;
  accentPrimary: string;
  accentOnPrimary: string;
  accentMuted: string;
  accentText: string;
  borderSubtle: string;
  borderStrong: string;
  borderFocus: string;
  overlayBackdrop: string;
  statusVerified: StatusToken;
  statusEstimated: StatusToken;
  statusMissing: StatusToken;
  statusDanger: StatusToken;
}

export const lightColors: SemanticThemeColors = {
  background: mikoPalette.warmIvory,
  surface: mikoPalette.white,
  surfaceElevated: mikoTones.ivoryCardElevated,
  surfaceSubtle: mikoTones.ivoryInset,
  textPrimary: mikoPalette.espresso,
  textSecondary: mikoTones.mutedInkLight,
  textInverse: mikoPalette.warmIvory,
  accentPrimary: mikoPalette.terracotta,
  accentOnPrimary: mikoPalette.espresso,
  accentMuted: mikoTones.terracottaTintLight,
  accentText: mikoTones.terracottaDeep,
  borderSubtle: mikoTones.ivoryBorder,
  borderStrong: mikoPalette.sandstone,
  borderFocus: mikoTones.terracottaDeep,
  overlayBackdrop: 'rgba(41, 37, 31, 0.45)',
  statusVerified: {
    background: mikoTones.sageTintLight,
    border: mikoPalette.sage,
    text: mikoTones.sageDeep,
    dot: mikoPalette.sage,
  },
  statusEstimated: {
    background: mikoTones.terracottaTintLight,
    border: mikoPalette.terracotta,
    text: mikoTones.terracottaDeep,
    dot: mikoPalette.terracotta,
  },
  statusMissing: {
    background: mikoTones.sandstoneTintLight,
    border: mikoPalette.sandstone,
    text: mikoTones.mutedInkLight,
    dot: mikoPalette.sandstone,
  },
  statusDanger: {
    background: mikoTones.dangerTintLight,
    border: mikoTones.dangerLight,
    text: mikoTones.dangerLight,
    dot: mikoTones.dangerLight,
  },
};

export const darkColors: SemanticThemeColors = {
  background: mikoPalette.espresso,
  surface: mikoTones.espressoSoft,
  surfaceElevated: mikoTones.espressoElevated,
  surfaceSubtle: '#221E19',
  textPrimary: mikoPalette.warmIvory,
  textSecondary: mikoTones.mutedInkDark,
  textInverse: mikoPalette.espresso,
  accentPrimary: mikoPalette.terracotta,
  accentOnPrimary: mikoPalette.espresso,
  accentMuted: mikoTones.terracottaTintDark,
  accentText: mikoPalette.terracotta,
  borderSubtle: mikoTones.espressoBorder,
  borderStrong: mikoPalette.sandstone,
  borderFocus: mikoPalette.terracotta,
  overlayBackdrop: 'rgba(20, 18, 15, 0.72)',
  statusVerified: {
    background: mikoTones.sageTintDark,
    border: mikoPalette.sage,
    text: '#C6D2C5',
    dot: '#93A691',
  },
  statusEstimated: {
    background: mikoTones.terracottaTintDark,
    border: mikoPalette.terracotta,
    text: '#E9B998',
    dot: mikoPalette.terracotta,
  },
  statusMissing: {
    background: mikoTones.sandstoneTintDark,
    border: mikoPalette.sandstone,
    text: mikoPalette.sandstone,
    dot: mikoPalette.sandstone,
  },
  statusDanger: {
    background: mikoTones.dangerTintDark,
    border: mikoTones.dangerDark,
    text: mikoTones.dangerDark,
    dot: mikoTones.dangerDark,
  },
};

export const fontFamilies = {
  headingRegular: 'Fredoka_400Regular',
  headingMedium: 'Fredoka_500Medium',
  headingSemiBold: 'Fredoka_600SemiBold',
  headingBold: 'Fredoka_700Bold',
  bodyRegular: 'NunitoSans_400Regular',
  bodyMedium: 'NunitoSans_500Medium',
  bodySemiBold: 'NunitoSans_600SemiBold',
  bodyBold: 'NunitoSans_700Bold',
  /** Logical family names preserved for documentation and fallback references. */
  heading: 'Fredoka',
  body: 'Nunito Sans',
  systemFallback: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'System',
  }),
} as const;

export type TypographyVariantName =
  'display' | 'h1' | 'h2' | 'h3' | 'bodyLarge' | 'body' | 'bodySmall' | 'caption' | 'label';

export interface TypographyScaleToken {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  fontWeight: TextStyle['fontWeight'];
}

export const typography = {
  fonts: fontFamilies,
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    display: 34,
  },
  lineHeights: {
    xs: 17,
    sm: 20,
    md: 24,
    lg: 26,
    xl: 30,
    xxl: 36,
    display: 42,
  },
  letterSpacing: {
    tight: -0.3,
    normal: 0,
    wide: 0.3,
    wider: 0.8,
  },
  weights: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  variants: {
    display: {
      fontFamily: fontFamilies.headingBold,
      fontSize: 34,
      lineHeight: 42,
      letterSpacing: -0.3,
      fontWeight: '700',
    },
    h1: {
      fontFamily: fontFamilies.headingSemiBold,
      fontSize: 28,
      lineHeight: 36,
      letterSpacing: -0.2,
      fontWeight: '600',
    },
    h2: {
      fontFamily: fontFamilies.headingSemiBold,
      fontSize: 22,
      lineHeight: 30,
      letterSpacing: 0,
      fontWeight: '600',
    },
    h3: {
      fontFamily: fontFamilies.headingMedium,
      fontSize: 18,
      lineHeight: 26,
      letterSpacing: 0,
      fontWeight: '500',
    },
    bodyLarge: {
      fontFamily: fontFamilies.bodyRegular,
      fontSize: 17,
      lineHeight: 25,
      letterSpacing: 0,
      fontWeight: '400',
    },
    body: {
      fontFamily: fontFamilies.bodyRegular,
      fontSize: 15,
      lineHeight: 22,
      letterSpacing: 0,
      fontWeight: '400',
    },
    bodySmall: {
      fontFamily: fontFamilies.bodyRegular,
      fontSize: 14,
      lineHeight: 20,
      letterSpacing: 0.1,
      fontWeight: '400',
    },
    caption: {
      fontFamily: fontFamilies.bodyMedium,
      fontSize: 12,
      lineHeight: 17,
      letterSpacing: 0.2,
      fontWeight: '500',
    },
    label: {
      fontFamily: fontFamilies.bodySemiBold,
      fontSize: 13,
      lineHeight: 18,
      letterSpacing: 0.3,
      fontWeight: '600',
    },
  } satisfies Record<TypographyVariantName, TypographyScaleToken>,
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 28,
  pill: 9999,
} as const;

export type ShadowLevel = 'none' | 'soft' | 'card' | 'floating';

export const elevation: Record<ShadowLevel, number> = {
  none: 0,
  soft: 2,
  card: 4,
  floating: 8,
};

export const shadows: Record<ShadowLevel, ViewStyle> = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: elevation.none,
  },
  soft: {
    shadowColor: mikoPalette.espresso,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: elevation.soft,
  },
  card: {
    shadowColor: mikoPalette.espresso,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: elevation.card,
  },
  floating: {
    shadowColor: mikoPalette.espresso,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: elevation.floating,
  },
};

export const motion = {
  durations: {
    fast: 140,
    normal: 220,
    gentle: 320,
  },
  pressedOpacity: 0.86,
  pressedScale: 0.98,
  spring: {
    damping: 18,
    stiffness: 220,
  },
} as const;

/** Minimum accessible touch target dimension following iOS HIG (44pt). */
export const TOUCH_TARGET_MIN_SIZE = 44;

export interface MikoTheme {
  mode: ThemeMode;
  colors: SemanticThemeColors;
  typography: typeof typography;
  spacing: typeof spacing;
  radii: typeof radii;
  shadows: typeof shadows;
  elevation: typeof elevation;
  motion: typeof motion;
}

export const lightTheme: MikoTheme = {
  mode: 'light',
  colors: lightColors,
  typography,
  spacing,
  radii,
  shadows,
  elevation,
  motion,
};

export const darkTheme: MikoTheme = {
  mode: 'dark',
  colors: darkColors,
  typography,
  spacing,
  radii,
  shadows,
  elevation,
  motion,
};

export const themes: Record<ThemeMode, MikoTheme> = {
  light: lightTheme,
  dark: darkTheme,
};
