import { Platform, type ViewStyle } from 'react-native';

/**
 * Approved MIKO Brand Palette.
 * Do not modify hex values without explicit brand approval.
 */
export const mikoPalette = {
  espresso: '#29251F',
  warmIvory: '#F5F0E6',
  terracotta: '#BD8058',
  sandstone: '#B8A68B',
  sage: '#788477',
  white: '#FFFFFF',
} as const;

export type ThemeMode = 'light' | 'dark';

export interface SemanticThemeColors {
  background: string;
  surface: string;
  surfaceSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textInverse: string;
  accentPrimary: string;
  accentSecondary: string;
  borderSubtle: string;
  borderStrong: string;
  badgeNeutral: string;
}

export const lightTheme: SemanticThemeColors = {
  background: mikoPalette.warmIvory,
  surface: mikoPalette.white,
  surfaceSubtle: mikoPalette.warmIvory,
  textPrimary: mikoPalette.espresso,
  textSecondary: mikoPalette.sage,
  textInverse: mikoPalette.warmIvory,
  accentPrimary: mikoPalette.terracotta,
  accentSecondary: mikoPalette.sage,
  borderSubtle: '#E5DDD0',
  borderStrong: mikoPalette.sandstone,
  badgeNeutral: mikoPalette.sandstone,
};

export const darkTheme: SemanticThemeColors = {
  background: mikoPalette.espresso,
  surface: '#342F28',
  surfaceSubtle: '#3F3931',
  textPrimary: mikoPalette.warmIvory,
  textSecondary: mikoPalette.sandstone,
  textInverse: mikoPalette.espresso,
  accentPrimary: mikoPalette.terracotta,
  accentSecondary: mikoPalette.sage,
  borderSubtle: '#4B443B',
  borderStrong: mikoPalette.sandstone,
  badgeNeutral: '#4B443B',
};

export const themes: Record<ThemeMode, SemanticThemeColors> = {
  light: lightTheme,
  dark: darkTheme,
};

/**
 * Typography tokens specifying Fredoka for rounded headings and Nunito Sans for body copy.
 * Font binaries are registered in Phase 1 via expo-font; system fallbacks keep Phase 0 safe.
 */
export const typography = {
  fonts: {
    heading: 'Fredoka',
    body: 'Nunito Sans',
    systemFallback: Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'System',
    }),
  },
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
    display: 36,
  },
  lineHeights: {
    xs: 16,
    sm: 20,
    md: 24,
    lg: 28,
    xl: 32,
    xxl: 38,
    display: 44,
  },
  weights: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },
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
  sm: 10,
  md: 16,
  lg: 20,
  xl: 24,
  pill: 9999,
} as const;

export const shadows: Record<'none' | 'soft' | 'card', ViewStyle> = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  soft: {
    shadowColor: mikoPalette.espresso,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  card: {
    shadowColor: mikoPalette.espresso,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
};
