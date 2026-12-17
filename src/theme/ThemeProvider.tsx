import React, {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { useSettingsStore } from '../store/useSettingsStore';
import { darkTheme, lightTheme, type AppTheme } from './themes';
import type { ResolvedThemeMode, ThemeMode } from './tokens';

interface ThemeContextValue {
  theme: AppTheme;
  /** The user's preference: light, dark or system. */
  mode: ThemeMode;
  /** The theme that is actually applied right now. */
  resolvedMode: ResolvedThemeMode;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const mode = useSettingsStore(state => state.themeMode);
  const setMode = useSettingsStore(state => state.setThemeMode);

  const resolvedMode: ResolvedThemeMode =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  const theme = resolvedMode === 'dark' ? darkTheme : lightTheme;

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      mode,
      resolvedMode,
      isDark: resolvedMode === 'dark',
      setMode,
    }),
    [theme, mode, resolvedMode, setMode],
  );

  return (
    <ThemeContext.Provider value={value}>
      <StatusBar
        barStyle={resolvedMode === 'dark' ? 'light-content' : 'dark-content'}
      />
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside a ThemeProvider');
  }
  return context;
}
