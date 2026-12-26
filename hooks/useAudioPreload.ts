import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { useProgress } from './useProgress';
import { startAudioPreloading, pauseAudioPreloading, prefetchAudioFiles } from '@/services/audioCache';
import { firstAudioSet } from '@/constants/audioCacheCatalog';
import { stopAudio } from '@/services/audio';
import { stopMaddSound } from '@/services/maddAudio';
import { stopDrawingSuccessSound } from '@/services/drawingSuccessAudio';

// Nonblocking background JS work while the app is visible, never an Android foreground service.
export function useAudioPreload(): void {
  const { ready, progress } = useProgress();
  const activeId = useRef(progress.lastLetter);
  activeId.current = progress.lastLetter;
  useEffect(() => {
    if (!ready || Platform.OS !== 'android') return;
    const stop = () => {
      try { pauseAudioPreloading(); } catch { /* Silent cleanup. */ }
      void stopAudio().catch(() => undefined);
      void stopMaddSound().catch(() => undefined);
      void stopDrawingSuccessSound().catch(() => undefined);
    };
    let subscription: ReturnType<typeof AppState.addEventListener> | null = null;
    try {
      if (!AppState.currentState || AppState.currentState === 'active') startAudioPreloading(activeId.current);
      subscription = AppState.addEventListener('change', state => {
        try { if (state === 'active') startAudioPreloading(activeId.current); else stop(); }
        catch { /* Lifecycle failures never reach the screen. */ }
      });
    } catch { /* Preview/native lifecycle unavailable. */ }
    return () => { try { subscription?.remove(); } catch { /* Silent cleanup. */ } stop(); };
  }, [ready]);
  useEffect(() => {
    if (!ready || Platform.OS !== 'android') return;
    try { void prefetchAudioFiles(firstAudioSet(progress.lastLetter), true).catch(() => undefined); }
    catch { /* Cache unavailable: keep bundled playback. */ }
  }, [ready, progress.lastLetter]);
}
