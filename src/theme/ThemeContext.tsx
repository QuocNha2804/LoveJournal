import React, { createContext, useContext, useMemo } from 'react';
import { darkColors, lightColors, ThemeColors, fonts, radii, spacing } from './tokens';
import { useJournal } from '@/store/JournalContext';

interface ThemeContextValue {
  mode: 'light' | 'dark';
  isDark: boolean;
  colors: ThemeColors;
  fonts: typeof fonts;
  radii: typeof radii;
  spacing: typeof spacing;
  toggleTheme: () => void;
  setTheme: (mode: 'light' | 'dark') => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { settings, updateSettings } = useJournal();
  const mode = settings.theme;
  const isDark = mode === 'dark';

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark,
      colors: isDark ? darkColors : lightColors,
      fonts,
      radii,
      spacing,
      toggleTheme: () => updateSettings({ theme: isDark ? 'light' : 'dark' }),
      setTheme: (next) => updateSettings({ theme: next }),
    }),
    [mode, isDark, updateSettings]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
