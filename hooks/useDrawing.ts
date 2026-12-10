import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { getGuide, distance, advanceDrawingTarget, type Point } from '@/services/drawing';
import { useProgress } from './useProgress';
import { playAudio, stopAudio } from '@/services/audio';

export function useDrawing(id: number) {
  const { award, setLastLetter } = useProgress();
  const [mode, setMode] = useState(0);
  const guide = useMemo(() => getGuide(id), [id]);
  const [paths, setPaths] = useState<Point[][]>([]);
  const [covered, setCovered] = useState(0);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState('');
  const current = useRef<Point[]>([]);
  const stepIndex = useRef(0);
  const next = useRef(0);
  const stray = useRef(0);
  const samples = useRef(0);
  const previous = useRef<Point | null>(null);
  const lastCheer = useRef(0);
  const active = useRef(false);
  const awarded = useRef(false);

  const reset = useCallback(() => {
    setPaths([]); setCovered(0); setDone(false); setMessage('');
    current.current = []; stepIndex.current = 0; next.current = 0;
    stray.current = 0; samples.current = 0; previous.current = null;
    lastCheer.current = 0; active.current = false; awarded.current = false;
  }, []);
  useEffect(() => {
    reset(); setLastLetter(id);
    return () => { active.current = false; void stopAudio(); };
  }, [id, mode, reset, setLastLetter]);

  const consume = useCallback((point: Point) => {
    const step = guide.steps[stepIndex.current];
    if (!step) return;
    samples.current++;
    if (!step.some(target => distance(target, point) < 35)) stray.current++;
    next.current = advanceDrawingTarget(step, next.current, point,
      step.length === 1 ? 13 : mode === 0 ? 22 : 20);
  }, [guide, mode]);

  const move = useCallback((point: Point) => {
    if (done || !active.current) return;
    const last = previous.current;
    if (last) {
      const count = Math.max(1, Math.ceil(distance(last, point) / 6));
      for (let index = 1; index <= count; index++) {
        consume({ x: last.x + (point.x - last.x) * index / count,
          y: last.y + (point.y - last.y) * index / count });
      }
    } else consume(point);
    previous.current = point;
    current.current.push(point);
    setPaths(old => old.length ? [...old.slice(0, -1), [...current.current]] : [[...current.current]]);
    const total = guide.steps.slice(0, stepIndex.current).reduce((sum, step) => sum + step.length, 0) + next.current;
    setCovered(total);
    if (total - lastCheer.current >= 10) {
      lastCheer.current = total; void playAudio('cheer_step.mp3');
    }
    const step = guide.steps[stepIndex.current];
    if (step && next.current === step.length && stepIndex.current < guide.steps.length - 1) {
      setMessage('أحسنت! ارفع إصبعك، ثم اتبع الرقم التالي.');
    }
  }, [done, consume, guide]);

  const begin = useCallback((point: Point) => {
    if (done || awarded.current) return;
    active.current = true; previous.current = null; current.current = [];
    setPaths(old => [...old, []]); move(point);
  }, [done, move]);

  const end = useCallback(() => {
    if (!active.current) return;
    active.current = false; previous.current = null;
    if (done || awarded.current) return;
    const step = guide.steps[stepIndex.current];
    if (step && next.current >= step.length) {
      stepIndex.current++; next.current = 0;
    }
    if (stepIndex.current >= guide.steps.length && samples.current > 12 && stray.current / Math.max(1, samples.current) < 0.45) {
      awarded.current = true; setDone(true);
      setMessage('أحسنت! رسمت الجسم ثم النقاط. جمعت ثلاث نجوم!');
      award('drawing', id, 3); void playAudio('cheer_success.mp3');
    } else if (stray.current / Math.max(1, samples.current) >= 0.45) {
      setMessage('لنحاول مجددًا، ابقَ قريبًا من مسار الحرف.');
    } else {
      const upcoming = guide.steps[stepIndex.current];
      setMessage(upcoming?.length === 1
        ? 'أحسنت! الآن المس نقطة الحرف، ثم ارفع إصبعك.'
        : 'أحسنت المحاولة! أكمل المسار من آخر نقطة وصلت إليها.');
    }
  }, [done, guide, award, id]);
  return { mode, setMode, guide, paths, covered, done, message, reset, begin, move, end };
}
