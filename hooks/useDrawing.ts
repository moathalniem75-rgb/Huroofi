import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { getGuide, distance, type Point } from '@/services/drawing';
import { createTraceState, traceSettings, beginTrace, moveTrace, endTrace, coveredTargets } from '@/services/traceRecognition';
import { useFontDrawingGuides } from './useFontDrawingGuides';
import { useProgress } from './useProgress';
import { playAudio, stopAudio } from '@/services/audio';
import { playDrawingSuccessSound, stopDrawingSuccessSound } from '@/services/drawingSuccessAudio';

export function useDrawing(id: number) {
  const { award, setLastLetter, progress } = useProgress();
  const [mode, setMode] = useState(0);
  const localGuide = useMemo(() => getGuide(id), [id]);
  // The four corrected handwriting guides use the existing working-letter
  // guide style; do not overwrite them with font-outline skeletons.
  const font = useFontDrawingGuides(!!localGuide.fontDerived);
  const guide = useMemo(() => localGuide.fontDerived
    ? font.data?.guides[String(id)] || localGuide : localGuide, [id, localGuide, font.data]);
  const trace = useMemo(() => createTraceState(), [id, mode, guide]);
  const settings = useMemo(() => guide.referenceTrace
    ? { bodyTolerance: 10, dotTolerance: 22, corridor: 26 }
    : traceSettings(!!guide.fontDerived, mode), [guide, mode]);
  const [paths, setPaths] = useState<Point[][]>([]);
  const [covered, setCovered] = useState(0);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState('');
  const current = useRef<Point[]>([]);
  const lastCheer = useRef(0);
  const awarded = useRef(false);
  const ready = guide.targets.length > 0;

  const reset = useCallback(() => {
    void stopDrawingSuccessSound();
    Object.assign(trace, createTraceState());
    setPaths([]); setCovered(0); setDone(false); setMessage('');
    current.current = []; lastCheer.current = 0; awarded.current = false;
  }, [trace]);
  useEffect(() => {
    reset(); setLastLetter(id);
    return () => { trace.active = false; void stopAudio(); void stopDrawingSuccessSound(); };
  }, [id, mode, trace, reset, setLastLetter]);
  useEffect(() => {
    if (progress.muted) void stopDrawingSuccessSound();
  }, [progress.muted]);

  const move = useCallback((point: Point) => {
    if (done || !ready || !trace.active) return;
    moveTrace(trace, guide.steps, point, settings);
    current.current.push(point);
    setPaths(old => old.length ? [...old.slice(0, -1), [...current.current]] : [[...current.current]]);
    const total = coveredTargets(trace, guide.steps);
    setCovered(total);
    if (total - lastCheer.current >= 10) {
      lastCheer.current = total; void playAudio('cheer_step.mp3');
    }
    const step = guide.steps[trace.step];
    if (step && trace.next === step.length && trace.step < guide.steps.length - 1) {
      setMessage(guide.referenceTrace
        ? 'أحسنت! ارفع إصبعك، ثم المس النقطة المعيّنة.'
        : guide.fontDerived
          ? 'أحسنت! ارفع إصبعك، ثم المس نقطة الحرف الأخيرة.'
          : 'أحسنت! ارفع إصبعك، ثم اتبع الرقم التالي.');
    }
  }, [done, ready, trace, guide, settings]);

  const begin = useCallback((point: Point) => {
    if (done || !ready || awarded.current) return;
    if (guide.referenceTrace) {
      const step = guide.steps[trace.step];
      const expected = step?.[trace.next];
      const tolerance = trace.step === 0 ? 14 : settings.dotTolerance;
      if (!expected || !Number.isFinite(point.x) || !Number.isFinite(point.y) || distance(point, expected) > tolerance) {
        setMessage(trace.step === 0
          ? 'ابدأ من النقطة الوردية، واتبع اتجاه السهم.'
          : 'أحسنت! الآن المس النقطة المعيّنة.');
        return;
      }
      setMessage('');
    }
    beginTrace(trace); current.current = [];
    setPaths(old => [...old, []]); move(point);
  }, [done, ready, trace, move, guide, settings]);

  const end = useCallback(() => {
    if (!trace.active) return;
    if (guide.referenceTrace && trace.step === 0) {
      const body = guide.steps[0];
      if (trace.next < body.length || trace.stray / Math.max(1, trace.samples) >= 0.45) {
        Object.assign(trace, createTraceState());
        current.current = [];
        setPaths([]); setCovered(0);
        setMessage('لنحاول مجددًا من النقطة الوردية، واتبع السهم حتى نهاية المسار.');
        return;
      }
    }
    endTrace(trace, guide.steps);
    if (done || awarded.current) return;
    if (trace.done) {
      awarded.current = true; setDone(true);
      setMessage('أحسنت! رسمت الجسم ثم النقاط. جمعت ثلاث نجوم!');
      award('drawing', id, 3); void playDrawingSuccessSound(progress.muted);
    } else if (trace.stray / Math.max(1, trace.samples) >= 0.45) {
      setMessage('لنحاول مجددًا، ابقَ قريبًا من مسار الحرف.');
    } else {
      const upcoming = guide.steps[trace.step];
      setMessage(guide.referenceTrace
        ? 'أحسنت! الآن المس النقطة المعيّنة، ثم ارفع إصبعك.'
        : upcoming?.length === 1
          ? 'أحسنت! الآن المس نقطة الحرف، ثم ارفع إصبعك.'
          : 'أحسنت المحاولة! أكمل المسار من آخر نقطة وصلت إليها.');
    }
  }, [done, trace, guide, award, id, progress.muted]);
  return { mode, setMode, guide, paths, covered, done, message, reset, begin, move, end, ready,
    fontChecks: font.data?.checks || [], fontLoading: font.loading, fontError: font.error, retryFont: font.retry };
}
