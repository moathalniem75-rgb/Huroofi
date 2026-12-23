import { useCallback, useEffect, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import { playMaddSound, stopMaddSound } from '@/services/maddAudio';
import { useProgress } from '@/hooks/useProgress';

export function useMaddAudio() {
  const { progress, ready } = useProgress();
  const focused = useRef(false);
  const muted = useRef(progress.muted);
  muted.current = progress.muted;

  useFocusEffect(useCallback(() => {
    focused.current = true;
    return () => {
      focused.current = false;
      void stopMaddSound();
    };
  }, []));

  useEffect(() => {
    if (progress.muted) void stopMaddSound();
  }, [progress.muted]);

  const playSyllable = useCallback((id: number, ending: number) => {
    if (!ready || !focused.current) return;
    void playMaddSound(id, ending, muted.current);
  }, [ready]);

  return { playSyllable };
}
