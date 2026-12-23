import React, { createContext, useContext, useMemo } from 'react';

import { PALETTES, Palette, ThemeName } from './tokens';
import { useStore } from '../state/store';

interface ThemeValue {
  name: ThemeName;
  c: Palette;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const name = useStore((s) => s.theme);
  const value = useMemo<ThemeValue>(
    () => ({ name, c: PALETTES[name], isDark: name === 'dark' }),
    [name],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const v = useContext(ThemeContext);
  if (!v) throw new Error('useTheme must be used within ThemeProvider');
  return v;
}
