// Pure, platform-independent recognizer shared by the drawing hook and font tests.
export interface TracePoint { x: number; y: number }
export interface TraceState {
  step: number; next: number; samples: number; stray: number;
  active: boolean; done: boolean; previous: TracePoint | null;
}
export interface TraceSettings { bodyTolerance: number; dotTolerance: number; corridor: number }
export function traceSettings(fontDerived: boolean, mode: number): TraceSettings {
  return fontDerived
    ? { bodyTolerance: mode === 0 ? 26 : 24, dotTolerance: 18, corridor: 40 }
    : { bodyTolerance: mode === 0 ? 22 : 20, dotTolerance: 13, corridor: 35 };
}
export function pointDistance(a: TracePoint, b: TracePoint): number { return Math.hypot(a.x - b.x, a.y - b.y); }
export function advanceDrawingTarget(step: TracePoint[], next: number, point: TracePoint, tolerance: number): number {
  let index = Math.min(step.length, Math.max(0, next));
  while (index < step.length && pointDistance(step[index], point) <= tolerance) index++;
  return index;
}
export function createTraceState(): TraceState {
  return { step: 0, next: 0, samples: 0, stray: 0, active: false, done: false, previous: null };
}
export function beginTrace(state: TraceState): void {
  if (state.done) return;
  state.active = true; state.previous = null;
}
function consume(state: TraceState, steps: TracePoint[][], point: TracePoint, settings: TraceSettings): void {
  const step = steps[state.step];
  if (!step) return;
  state.samples++;
  if (!step.some(target => pointDistance(target, point) <= settings.corridor)) state.stray++;
  state.next = advanceDrawingTarget(step, state.next, point,
    step.length === 1 ? settings.dotTolerance : settings.bodyTolerance);
}
export function moveTrace(state: TraceState, steps: TracePoint[][], point: TracePoint, settings: TraceSettings): void {
  if (!state.active || state.done || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
  const previous = state.previous;
  if (previous) {
    const count = Math.max(1, Math.ceil(pointDistance(previous, point) / 6));
    for (let index = 1; index <= count; index++) consume(state, steps, {
      x: previous.x + (point.x - previous.x) * index / count,
      y: previous.y + (point.y - previous.y) * index / count,
    }, settings);
  } else consume(state, steps, point, settings);
  state.previous = point;
}
export function endTrace(state: TraceState, steps: TracePoint[][]): void {
  if (!state.active) return;
  state.active = false; state.previous = null;
  const step = steps[state.step];
  if (step && state.next >= step.length) { state.step++; state.next = 0; }
  state.done = steps.length > 0 && state.step === steps.length && state.samples > 12
    && state.stray / Math.max(1, state.samples) < 0.45;
}
export function coveredTargets(state: TraceState, steps: TracePoint[][]): number {
  return steps.slice(0, state.step).reduce((count, step) => count + step.length, 0) + state.next;
}
