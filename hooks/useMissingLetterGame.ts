import { useCallback, useEffect, useRef, useState } from 'react';
import { createMissingLetterSession } from '@/services/missingLetterGame';
import { missingLetterRoundCount } from '@/constants/missingLetterWords';
import { playDrawingSuccessSound, stopDrawingSuccessSound } from '@/services/drawingSuccessAudio';
import { useProgress } from '@/hooks/useProgress';

// Transient session history only; no saved progress or other section is changed.
let previousSessionIds: number[] = [];

export function useMissingLetterGame() {
  const { progress } = useProgress();
  const [rounds, setRounds] = useState(() => createMissingLetterSession(previousSessionIds));
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [attempt, setAttempt] = useState(0);
  const [checking, setChecking] = useState(false);
  const [done, setDone] = useState(false);
  const locked = useRef(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (advanceTimer.current !== null) clearTimeout(advanceTimer.current);
    if (retryTimer.current !== null) clearTimeout(retryTimer.current);
    advanceTimer.current = null;
    retryTimer.current = null;
  }, []);

  useEffect(() => { previousSessionIds = rounds.map(item => item.letterId); }, [rounds]);
  useEffect(() => () => {
    clearTimers();
    void stopDrawingSuccessSound();
  }, [clearTimers]);
  useEffect(() => {
    if (progress.muted) void stopDrawingSuccessSound();
  }, [progress.muted]);

  const choose = useCallback((letter: string) => {
    const round = rounds[index];
    if (locked.current || done || !round.choices.includes(letter)) return;
    locked.current = true;
    setChecking(true);
    setSelected(letter);
    if (letter !== round.letter) {
      setFeedback('wrong');
      setAttempt(value => value + 1);
      retryTimer.current = setTimeout(() => {
        retryTimer.current = null;
        locked.current = false;
        setChecking(false);
      }, 280);
      return;
    }
    setFeedback('correct');
    setScore(value => value + 1);
    // Reuse only the existing bundled success recording, once per solved card.
    void playDrawingSuccessSound(progress.muted);
    advanceTimer.current = setTimeout(() => {
      advanceTimer.current = null;
      if (index + 1 === missingLetterRoundCount) {
        setDone(true);
      } else {
        setIndex(value => value + 1);
        setSelected(null);
        setFeedback('idle');
        setChecking(false);
        locked.current = false;
      }
    }, 1400);
  }, [done, index, progress.muted, rounds]);

  const restart = useCallback(() => {
    clearTimers();
    void stopDrawingSuccessSound();
    setRounds(createMissingLetterSession(rounds.map(item => item.letterId)));
    setIndex(0);
    setScore(0);
    setSelected(null);
    setFeedback('idle');
    setAttempt(0);
    setChecking(false);
    setDone(false);
    locked.current = false;
  }, [clearTimers, rounds]);

  return {
    round: rounds[index], index, score, selected, feedback, attempt, done,
    disabled: checking || feedback === 'correct' || done,
    total: missingLetterRoundCount, choose, restart,
  };
}
