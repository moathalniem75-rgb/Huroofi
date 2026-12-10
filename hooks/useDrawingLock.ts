import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Platform } from 'react-native';
import { useNavigation } from 'expo-router';

// One transient lock for the finger-down interval only; no persistent state.
export function useDrawingLock() {
  const navigation = useNavigation();
  const [locked, setLocked] = useState(false);
  const active = useRef(false);
  const start = useCallback(() => {
    active.current = true;
    navigation.setOptions({ gestureEnabled: false });
    setLocked(true);
  }, [navigation]);
  const stop = useCallback(() => {
    active.current = false;
    navigation.setOptions({ gestureEnabled: true });
    setLocked(false);
  }, [navigation]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', event => {
      if (active.current) event.preventDefault();
    });
    const back = Platform.OS === 'android'
      ? BackHandler.addEventListener('hardwareBackPress', () => active.current)
      : null;
    const blur = navigation.addListener('blur', stop);
    const appState = AppState.addEventListener('change', state => {
      if (state !== 'active') stop();
    });
    return () => {
      active.current = false;
      unsubscribe(); blur(); appState.remove();
      back?.remove();
      navigation.setOptions({ gestureEnabled: true });
    };
  }, [navigation, stop]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !locked) return;
    // Browser APIs remain inside the effect, safe for Expo static rendering.
    const bodyOverscroll = document.body.style.overscrollBehavior;
    const rootOverscroll = document.documentElement.style.overscrollBehavior;
    document.body.style.overscrollBehavior = 'none';
    document.documentElement.style.overscrollBehavior = 'none';
    const preventScroll = (event: Event) => {
      if (active.current && event.cancelable) event.preventDefault();
    };
    const preventBackKey = (event: KeyboardEvent) => {
      if (active.current && ((event.altKey && event.key === 'ArrowLeft') || event.key === 'Backspace')) event.preventDefault();
    };
    // Also release when the primary pointer ends outside the canvas/iframe
    // focus is lost, so no cancelled interaction leaves the page locked.
    const releaseTouch = (event: TouchEvent) => {
      if (event.touches.length === 0) stop();
    };
    const releasePointer = (event: PointerEvent) => {
      if (event.isPrimary) stop();
    };
    window.addEventListener('blur', stop);
    document.addEventListener('touchend', releaseTouch, true);
    document.addEventListener('touchcancel', releaseTouch, true);
    document.addEventListener('pointerup', releasePointer, true);
    document.addEventListener('pointercancel', releasePointer, true);
    document.addEventListener('touchmove', preventScroll, { passive: false });
    document.addEventListener('wheel', preventScroll, { passive: false });
    document.addEventListener('keydown', preventBackKey);
    return () => {
      document.body.style.overscrollBehavior = bodyOverscroll;
      document.documentElement.style.overscrollBehavior = rootOverscroll;
      document.removeEventListener('touchmove', preventScroll);
      document.removeEventListener('wheel', preventScroll);
      document.removeEventListener('keydown', preventBackKey);
      window.removeEventListener('blur', stop);
      document.removeEventListener('touchend', releaseTouch, true);
      document.removeEventListener('touchcancel', releaseTouch, true);
      document.removeEventListener('pointerup', releasePointer, true);
      document.removeEventListener('pointercancel', releasePointer, true);
    };
  }, [locked, stop]);
  return { locked, start, stop };
}
