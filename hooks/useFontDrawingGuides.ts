import { useEffect, useState, useCallback } from 'react';
import { loadFontDrawingGuides, type FontDrawingData } from '@/services/fontDrawingGuides';

export function useFontDrawingGuides(enabled: boolean) {
  const [data, setData] = useState<FontDrawingData | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled || data) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true); setError('');
    loadFontDrawingGuides().then(result => {
      if (!cancelled) setData(result);
    }).catch(() => {
      if (!cancelled) setError('تعذّر تجهيز دليل الخط المحلي. حاول مرة أخرى.');
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [enabled, data, attempt]);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  return { data, loading, error, retry };
}
