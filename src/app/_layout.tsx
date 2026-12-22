import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { Toaster } from '@/components/toast';
import { queryClient } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { SearchDraftProvider } from '@/lib/search-draft';
import { fontFamilies } from '@/theme/colors';
import { AppThemeProvider, useTheme } from '@/theme/theme-provider';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });

  return (
    <QueryClientProvider client={queryClient}>
      <AppThemeProvider>
        <SearchDraftProvider>
          <RootNavigator fontsLoaded={fontsLoaded} />
          <Toaster />
        </SearchDraftProvider>
      </AppThemeProvider>
    </QueryClientProvider>
  );
}

function RootNavigator({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { isAuthenticated, isLoading } = useAuth();
  const { colors, scheme } = useTheme();
  const ready = fontsLoaded && !isLoading;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // Keep the splash screen up until fonts are loaded and we know whether the user is signed in.
  if (!ready) return null;

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerTintColor: colors.primary,
          headerTitleStyle: { fontFamily: fontFamilies['600'], color: colors.foreground },
          headerStyle: { backgroundColor: colors.card },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.background },
        }}>
        {/* Signed-in screens (web: routes shown only when authenticated) */}
        <Stack.Protected guard={isAuthenticated} redirectTo="welcome">
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="questionnaire" options={{ title: 'Find Gifts' }} />
          <Stack.Screen name="more-details" options={{ title: 'Add More Details' }} />
          <Stack.Screen name="results" options={{ title: 'Gift Ideas' }} />
          <Stack.Screen name="credits" options={{ title: 'Credits' }} />
          <Stack.Screen name="admin" options={{ title: 'Admin Panel' }} />
        </Stack.Protected>

        {/* Signed-out screens (web: landing, /login, /register) */}
        <Stack.Protected guard={!isAuthenticated} redirectTo="(tabs)">
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ title: 'Sign In' }} />
          <Stack.Screen name="register" options={{ title: 'Create Account' }} />
          <Stack.Screen name="forgot-password" options={{ title: 'Reset Password' }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
