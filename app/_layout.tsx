import { AbrilFatface_400Regular, useFonts } from '@expo-google-fonts/abril-fatface';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { logSupabaseEnvDiagnostics } from '@/lib/env';
import { AuthProvider } from '@/contexts/auth-context';
import { GoalsProvider } from '@/contexts/goals-context';
import { LocaleProvider } from '@/contexts/locale-context';
import { PracticeLogProvider } from '@/contexts/practice-log-context';
import { ClassLogProvider } from '@/contexts/class-log-context';

SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  initialRouteName: 'index',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded, fontError] = useFonts({
    AbrilFatface_400Regular,
  });

  useEffect(() => {
    logSupabaseEnvDiagnostics();
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <LocaleProvider>
          <AuthProvider>
            <GoalsProvider>
              <PracticeLogProvider>
                <ClassLogProvider>
                  <Stack screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="index" />
                    <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
                    <Stack.Screen name="(tabs)" />
                    <Stack.Screen name="dance" options={{ animation: 'fade', gestureEnabled: false }} />
                    <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
                  </Stack>
                </ClassLogProvider>
              </PracticeLogProvider>
            </GoalsProvider>
          </AuthProvider>
        </LocaleProvider>
        <StatusBar style="auto" />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
