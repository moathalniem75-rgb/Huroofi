import { Platform } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { splashTiming } from '@/constants/splashTheme';

let nativeHeld = false;

export function holdNativeSplash(): void {
  if (Platform.OS === 'web' || nativeHeld) return;
  nativeHeld = true;
  void SplashScreen.preventAutoHideAsync().catch(() => undefined);
}

export async function hideNativeSplash(): Promise<void> {
  if (Platform.OS === 'web') return;
  try { await SplashScreen.hideAsync(); } catch { /* Never block entry to the existing home. */ }
}

export function getSplashDuration(): number {
  return splashTiming.visible;
}

export function normalizeSplashDimensions(width: number, height: number) {
  return {
    width: Number.isFinite(width) && width > 0 ? width : 375,
    height: Number.isFinite(height) && height > 0 ? height : 667,
  };
}

export function getSplashLayout(width: number, height: number, verticalInsets: number) {
  const dimensions = normalizeSplashDimensions(width, height);
  const landscape = dimensions.width > dimensions.height;
  const availableHeight = Math.max(1, dimensions.height - verticalInsets);
  const contentWidth = Math.max(1, Math.min(dimensions.width, landscape ? 960 : 640));
  const artSize = Math.max(1, Math.min(
    landscape ? contentWidth * 0.5 - 24 : contentWidth - 32,
    availableHeight - (landscape ? 104 : 232),
    560,
  ));
  return {
    landscape,
    artSize,
    titleSize: Math.max(24, Math.min(52, (landscape ? contentWidth * 0.5 : contentWidth) * 0.12)),
    letterSize: Math.max(1, artSize * 0.2),
  };
}
