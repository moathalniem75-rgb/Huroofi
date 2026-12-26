import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Cairo_400Regular, Cairo_700Bold } from '@expo-google-fonts/cairo';
import { AlertProvider } from '@/template';
import { ProgressProvider } from '@/contexts/ProgressContext';
import { useProgress } from '@/hooks/useProgress';
import { useAudioPreload } from '@/hooks/useAudioPreload';
import { colors, space } from '@/constants/theme';

function Navigation() {
  const { ready } = useProgress();
  useAudioPreload();
  if (!ready) return <View style={styles.loading}><ActivityIndicator color={colors.primary}/><Text style={styles.label}>نجهّز رحلة الحروف…</Text></View>;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.cream }, animation: 'fade', animationDuration: 200 }}><Stack.Screen name="index"/><Stack.Screen name="(tabs)"/></Stack>;
}

export function RootLayout() {
  const [loaded, error] = useFonts({ CairoRegular: Cairo_400Regular, CairoBold: Cairo_700Bold });
  return (
    <AlertProvider>
      <SafeAreaProvider>
        <StatusBar style="dark"/>
        {loaded ? <ProgressProvider><Navigation/></ProgressProvider> : <View style={styles.loading}><ActivityIndicator color={colors.primary}/><Text style={styles.label}>{error ? 'تعذّر تحميل الخط المحلي. أعد فتح التطبيق.' : 'حروفي · نتعلّم ونكتشف معًا'}</Text></View>}
      </SafeAreaProvider>
    </AlertProvider>
  );
}
export default RootLayout;
const styles = StyleSheet.create({ loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream, gap: space.md }, label: { fontSize: 16, color: colors.primary, textAlign: 'center' } });
