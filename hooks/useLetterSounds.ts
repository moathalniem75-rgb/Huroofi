import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getLetterSoundLetters, playLetterSound, stopAudio } from '@/services/audio';
import type { Letter } from '@/services/letters';
import { useProgress } from '@/hooks/useProgress';

type PlaybackState = 'idle' | 'loading' | 'played' | 'error';

export function useLetterSounds() {
  const { progress, ready, setLastLetter } = useProgress();
  const letters = useMemo(() => getLetterSoundLetters(), []);
  const [selected, setSelected] = useState(0);
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const focused = useRef(false);
  const request = useRef(0);
  const muted = useRef(progress.muted);
  muted.current = progress.muted;

  useFocusEffect(useCallback(() => {
    focused.current = true;
    return () => {
      focused.current = false;
      request.current += 1;
      void stopAudio();
    };
  }, []));

  const selectLetter = useCallback(async (letter: Letter) => {
    if (!ready) return;
    const currentRequest = ++request.current;
    setSelected(letter.id);
    setLastLetter(letter.id);
    if (muted.current) {
      setPlaybackState('idle');
      return;
    }
    setPlaybackState('loading');
    const played = await playLetterSound(letter.id);
    if (!focused.current || currentRequest !== request.current) return;
    setPlaybackState(muted.current ? 'idle' : played ? 'played' : 'error');
  }, [ready, setLastLetter]);

  const selectedLetter = letters.find(letter => letter.id === selected);
  const statusText = progress.muted
    ? 'الصوت مكتوم من إعدادات ولي الأمر.'
    : playbackState === 'loading'
      ? `نحمّل تسجيل حرف ${selectedLetter?.name ?? ''}…`
      : playbackState === 'error'
        ? 'تعذّر تشغيل التسجيل. المس الحرف للمحاولة مرة أخرى.'
        : selectedLetter
          ? `حرف ${selectedLetter.name} · المس البطاقة لتسمعه مرة أخرى.`
          : '';

  return { letters, selected, selectLetter, statusText, playbackState, muted: progress.muted, ready };
}
