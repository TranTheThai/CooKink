import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme as useNativeColorScheme } from 'react-native';
import { useColorScheme } from 'nativewind';
import { getThemeMode, setThemeMode as persistThemeMode } from '../storage';
import { THEME_COLORS, type ResolvedTheme, type ThemeMode } from '../theme';

type ThemeContextValue = {
  themeMode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  isDark: boolean;
  colors: typeof THEME_COLORS.light | typeof THEME_COLORS.dark;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const getResolvedTheme = (
  themeMode: ThemeMode,
  systemScheme: 'light' | 'dark' | null | undefined,
): ResolvedTheme => {
  if (themeMode === 'system') {
    return systemScheme === 'dark' ? 'dark' : 'light';
  }

  return themeMode;
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useNativeColorScheme();
  const { setColorScheme } = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('light');
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const hydrateThemeMode = async () => {
      const storedMode = await getThemeMode();
      if (cancelled) return;

      setThemeModeState(storedMode || 'light');
      setHasHydrated(true);
    };

    void hydrateThemeMode();

    return () => {
      cancelled = true;
    };
  }, []);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    setThemeModeState(mode);
    await persistThemeMode(mode);
  }, []);

  const resolvedTheme = getResolvedTheme(themeMode, systemScheme);
  const isDark = resolvedTheme === 'dark';
  const colors = THEME_COLORS[resolvedTheme];

  useEffect(() => {
    setColorScheme(themeMode);
  }, [themeMode, setColorScheme]);

  const toggleTheme = useCallback(async () => {
    await setThemeMode(isDark ? 'light' : 'dark');
  }, [isDark, setThemeMode]);

  const value = useMemo(
    () => ({
      themeMode,
      resolvedTheme,
      isDark,
      colors,
      setThemeMode,
      toggleTheme,
    }),
    [colors, isDark, resolvedTheme, setThemeMode, themeMode, toggleTheme],
  );

  if (!hasHydrated) return null;

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};
