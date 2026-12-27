import { useEffect } from 'react';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Loading } from '@/components/ui';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { PreferencesProvider, useAppColorScheme } from '@/context/PreferencesContext';
import { ToastProvider } from '@/context/ToastContext';
import { fontFiles, usePalette } from '@/theme';

export { ErrorBoundary } from 'expo-router';
export const unstable_settings = { initialRouteName: '(tabs)' };

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts(fontFiles);
  // Font hỏng thì app vẫn mở được bằng chữ mặc định của máy.
  const ready = loaded || !!error;
  useEffect(() => { if (ready) void SplashScreen.hideAsync(); }, [ready]);
  if (!ready) return null;
  return <PreferencesProvider><ToastProvider><AuthProvider><Navigation /></AuthProvider></ToastProvider></PreferencesProvider>;
}

function Navigation() {
  const dark = useAppColorScheme() === 'dark';
  const palette = usePalette();
  const { isLoading } = useAuth();
  const base = dark ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, primary: palette.accent, background: palette.background, card: palette.card, text: palette.text, border: palette.border } };
  return <ThemeProvider value={theme}>
    <StatusBar style={dark ? 'light' : 'dark'} />
    {isLoading ? <Loading /> : <Stack screenOptions={{ headerShown: false }} />}
  </ThemeProvider>;
}
