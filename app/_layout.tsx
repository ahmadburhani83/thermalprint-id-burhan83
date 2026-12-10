import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';
import { PrinterConnectModal } from '../src/components/PrinterConnectModal';
import { PrinterProvider } from '../src/context/PrinterContext';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <PrinterProvider>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="privacy" options={{ title: 'Kebijakan Privasi' }} />
        <Stack.Screen name="terms" options={{ title: 'Syarat & Ketentuan' }} />
        <Stack.Screen name="delete-account" options={{ title: 'Hapus Data Lokal' }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Info Aplikasi' }} />
      </Stack>
      <PrinterConnectModal />
    </PrinterProvider>
  );
}
