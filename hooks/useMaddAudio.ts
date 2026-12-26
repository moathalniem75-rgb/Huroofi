import { useCallback, useEffect, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import { playMaddSound, stopMaddSound, type MaddPlaybackErrorHandler } from '@/services/maddAudio';
import { useAlert } from '@/template';
import { maddIntroTexts } from '@/constants/maddIntroSoundAssets';
import { useProgress } from '@/hooks/useProgress';

export function useMaddAudio() {
  const { progress, ready } = useProgress();
  const { showAlert } = useAlert();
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

  const reportPlaybackError = useCallback<MaddPlaybackErrorHandler>((filename, message) => {
    if (!focused.current || muted.current) return;
    showAlert('تعذّر تشغيل الصوت', `assets/audio/${filename}\n${message}`);
  }, [showAlert]);

  const playSyllable = useCallback((id: number, ending: number, useIntroRecording = false) => {
    if (!ready || !focused.current) return;
    // Both requested sets use the same function as all the other Madd cards.
    // Opt in only from their tap handlers; unrelated Alef/tab cards are unchanged.
    void playMaddSound(id, ending, muted.current, useIntroRecording,
      useIntroRecording ? reportPlaybackError : undefined);
  }, [ready, reportPlaybackError]);

  const playIntro = useCallback((ending: number) => {
    playSyllable(1, ending, true);
  }, [playSyllable]);

  return { playSyllable, playIntro, introTexts: maddIntroTexts };
}
