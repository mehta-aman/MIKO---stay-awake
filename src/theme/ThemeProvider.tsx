import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { themes, type MikoTheme, type ThemeMode } from './tokens';

export interface ThemeContextValue {
  mode: ThemeMode;
  theme: MikoTheme;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  theme: themes.light,
  isDark: false,
  setMode: () => {},
  toggleMode: () => {},
});

export interface MikoThemeProviderProps {
  /** Defaults to Warm Ivory light mode unless explicitly overridden. */
  initialMode?: ThemeMode;
  children: ReactNode;
}

/** Provides active MIKO light or warm Espresso dark theme tokens throughout the tree. */
export function MikoThemeProvider({ initialMode = 'light', children }: MikoThemeProviderProps) {
  const [mode, setMode] = useState<ThemeMode>(initialMode);

  const toggleMode = useCallback(() => {
    setMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      theme: themes[mode],
      isDark: mode === 'dark',
      setMode,
      toggleMode,
    }),
    [mode, toggleMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Reads the current MIKO theme tokens and mode switcher. */
export function useMikoTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
