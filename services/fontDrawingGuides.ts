import bundled from '@/constants/fontDrawingGuides.json';
import type { Guide } from './drawing';
import { createTraceState, beginTrace, moveTrace, endTrace, traceSettings, coveredTargets } from './traceRecognition';

export interface FontTraceCheck { id: number; exactTrace: boolean; childJitterTrace: boolean; bothModes: boolean }
export interface FontDrawingData { guides: Record<string, Guide>; checks: FontTraceCheck[] }
let pending: Promise<FontDrawingData> | null = null;

function validate(guides: Record<string, Guide>): FontTraceCheck[] {
  const checks: FontTraceCheck[] = [];
  for (const id of [5, 6, 7, 26]) {
    const guide = guides[String(id)];
    if (!guide?.fontDerived || !guide.fontPath || !guide.targets.length) throw new Error(`Cairo guide ${id} was not generated`);
    for (const mode of [0, 1]) for (const jitter of [0, 8]) {
      const state = createTraceState();
      for (const step of guide.steps) {
        beginTrace(state);
        step.forEach((point, index) => moveTrace(state, guide.steps, {
          x: point.x + (index % 2 ? jitter : -jitter),
          y: point.y + (index % 3 ? jitter / 2 : -jitter / 2),
        }, traceSettings(true, mode)));
        endTrace(state, guide.steps);
      }
      if (!state.done || coveredTargets(state, guide.steps) !== guide.targets.length) {
        throw new Error(`Cairo ${id}: trace check failed in mode ${mode}`);
      }
    }
    checks.push({ id, exactTrace: true, childJitterTrace: true, bothModes: true });
  }
  return checks;
}
export function loadFontDrawingGuides(): Promise<FontDrawingData> {
  if (pending) return pending;
  pending = (async () => {
    const data = bundled as FontDrawingData;
    if (data.checks.length === 4 && Object.keys(data.guides).length === 4) {
      return { guides: data.guides, checks: validate(data.guides) };
    }
    // Live Preview may not restart Expo config after a source edit. Generate
    // from the SAME bundled font locally, rather than relying on that restart.
    // Keep filesystem/native-module initialization out of the router's startup
    // import graph. A missing host capability is handled by the drawing hook,
    // never by an uncaught exception while launching Home.
    const { readBundledFont } = await import('./fontFile');
    const geometry: { deriveFontGuides(buffer: Uint8Array): Record<string, Guide> } = require('../scripts/font-guide-geometry');
    const guides = geometry.deriveFontGuides(await readBundledFont());
    const checks = validate(guides);
    for (const check of checks) console.info(`[drawing] Cairo ${check.id}: exact and child-jitter traces PASS in both modes.`);
    return { guides, checks };
  })().catch(error => {
    pending = null;
    console.error('[drawing] Could not derive a safe guide from the bundled Cairo font.', error);
    throw error;
  });
  return pending;
}
