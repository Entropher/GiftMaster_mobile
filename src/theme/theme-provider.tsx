import { useQuery } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useAuth } from '@/lib/auth';
import type { UserPreferences } from '@/lib/types';
import { darkColors, lightColors, type ThemeColors } from '@/theme/colors';

type ThemeValue = { colors: ThemeColors; scheme: 'light' | 'dark' };

const ThemeContext = createContext<ThemeValue>({ colors: lightColors, scheme: 'light' });

export function useTheme() {
  return useContext(ThemeContext);
}

// Builds a StyleSheet from the current theme colors, rebuilding only when the theme changes.
// Pass a function defined at module level so it stays the same between renders.
export function useThemedStyles<T>(factory: (colors: ThemeColors) => T): T {
  const { colors } = useTheme();
  return useMemo(() => factory(colors), [colors, factory]);
}

// Light / dark / system, chosen on the Options screen and stored on the server (as on the website).
export function AppThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const { isAuthenticated } = useAuth();
  const { data: prefs } = useQuery<UserPreferences>({
    queryKey: ['/api/preferences'],
    enabled: isAuthenticated,
  });

  const preference = isAuthenticated ? (prefs?.theme ?? 'system') : 'system';
  const scheme: 'light' | 'dark' =
    preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo<ThemeValue>(
    () => ({ scheme, colors: scheme === 'dark' ? darkColors : lightColors }),
    [scheme],
  );

  const navigationTheme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: value.colors.primary,
        background: value.colors.background,
        card: value.colors.card,
        text: value.colors.foreground,
        border: value.colors.border,
        notification: value.colors.primary,
      },
    };
  }, [scheme, value]);

  return (
    <ThemeContext.Provider value={value}>
      <NavigationThemeProvider value={navigationTheme}>{children}</NavigationThemeProvider>
    </ThemeContext.Provider>
  );
}
