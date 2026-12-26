import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing } from 'react-native';
import { getSplashDuration, getSplashLayout, hideNativeSplash, normalizeSplashDimensions } from '@/services/splash';
import { splashTiming } from '@/constants/splashTheme';

export function useLaunchSplash() {
  const [artworkReady, setArtworkReady] = useState(false);
  const [finished, setFinished] = useState(false);
  const markArtworkReady = useCallback(() => setArtworkReady(true), []);

  useEffect(() => {
    // A rendering error must not leave the native splash or launch screen stuck.
    const fallback = setTimeout(markArtworkReady, splashTiming.artworkFallback);
    return () => clearTimeout(fallback);
  }, [markArtworkReady]);

  useEffect(() => {
    if (!artworkReady) return;
    let mounted = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    void hideNativeSplash().then(() => {
      if (mounted) timer = setTimeout(() => setFinished(true), getSplashDuration());
    });
    return () => {
      mounted = false;
      if (timer !== null) clearTimeout(timer);
    };
  }, [artworkReady]);

  return { finished, markArtworkReady };
}

export function useSplashMotion(verticalInsets: number) {
  const [dimensions, setDimensions] = useState({ width: 375, height: 667 });
  const floats = useRef([new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)]).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const update = () => {
      const next = Dimensions.get('window');
      setDimensions(normalizeSplashDimensions(next.width, next.height));
    };
    update();
    const subscription = Dimensions.addEventListener('change', update);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    const animations = floats.map((value, index) => Animated.loop(Animated.sequence([
      Animated.delay(index * 160),
      Animated.timing(value, { toValue: 1, duration: splashTiming.float, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false }),
      Animated.timing(value, { toValue: 0, duration: splashTiming.float, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false }),
    ])));
    const loading = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: splashTiming.pulse, useNativeDriver: true, isInteraction: false }),
      Animated.timing(pulse, { toValue: 0, duration: splashTiming.pulse, useNativeDriver: true, isInteraction: false }),
    ]));
    animations.forEach(animation => animation.start());
    loading.start();
    return () => {
      animations.forEach(animation => animation.stop());
      loading.stop();
    };
  }, [floats, pulse]);

  const layout = getSplashLayout(dimensions.width, dimensions.height, verticalInsets);
  return { layout, floats, pulse };
}
