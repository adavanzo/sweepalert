import { DarkTheme, DefaultTheme, NavigationContainer, Theme } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { Onest_400Regular } from '@expo-google-fonts/onest/400Regular';
import { Onest_500Medium } from '@expo-google-fonts/onest/500Medium';
import { Onest_600SemiBold } from '@expo-google-fonts/onest/600SemiBold';
import { Onest_700Bold } from '@expo-google-fonts/onest/700Bold';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RootNavigator } from './src/navigation/RootNavigator';
import { startAppLifecycle } from './src/state/lifecycle';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';

function navTheme(isDark: boolean, bg: string, card: string, ink: string, accent: string): Theme {
  const base = isDark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: { ...base.colors, background: bg, card, text: ink, primary: accent, border: 'transparent' },
  };
}

function Inner() {
  const { c, isDark } = useTheme();
  // The engine (store.init) is kicked by the persist rehydrate hook in
  // state/store.ts, after AsyncStorage hydration — not here, which could race it.
  // Foreground refresh / hydration retry (one listener, removed on unmount).
  useEffect(() => startAppLifecycle(), []);

  const [fontsLoaded, fontError] = useFonts({ Onest_400Regular, Onest_500Medium, Onest_600SemiBold, Onest_700Bold });
  // Bundled files, so this is a frame or two. On an error, carry on in the
  // system font rather than holding the app back.
  if (!fontsLoaded && !fontError) return <View style={{ flex: 1, backgroundColor: c.bg }} />;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <NavigationContainer theme={navTheme(isDark, c.bg, c.card, c.ink, c.accent)}>
        <RootNavigator />
      </NavigationContainer>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <Inner />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
