import type { Audio } from 'expo-av';
import { getAudioPlaybackRuntime } from './audioRuntime';
import { cachedOrBundledAudio } from './audioCache';
import { successAudioFilename } from '@/constants/audioCacheCatalog';
import { drawingSuccessSoundAsset } from '@/constants/drawingSuccessSoundAsset';

// Shared ONLY by Letter Drawing and the existing Letters Race success trigger.
// The verified manifest preserves uploaded filenames and omits missing files.
export const SUCCESS_SOUND: number | null = drawingSuccessSoundAsset;

let player: Audio.Sound | null = null;
let generation = 0;
let operations: Promise<void> = Promise.resolve();

function enqueue(operation: () => Promise<void>): Promise<void> {
  const result = operations.then(operation, operation);
  operations = result.catch(() => undefined);
  return operations;
}

async function releasePlayer(): Promise<boolean> {
  const previous = player;
  if (!previous) return true;
  try { previous.setOnPlaybackStatusUpdate(null); } catch { /* Silent skip. */ }
  let released = false;
  try { await previous.stopAsync(); released = true; } catch { /* Unload also stops playback. */ }
  try { await previous.unloadAsync(); released = true; } catch { /* Silent skip. */ }
  if (released && player === previous) player = null;
  return released;
}

export function stopDrawingSuccessSound(): Promise<void> {
  generation += 1;
  return enqueue(async () => { await releasePlayer(); });
}

export function playDrawingSuccessSound(muted: boolean): Promise<void> {
  const source = SUCCESS_SOUND;
  const request = ++generation;
  return enqueue(async () => {
    if (request !== generation) return;
    // Never start another success sound unless the previous one was released.
    if (!await releasePlayer() || request !== generation || muted) return;
    let created: Audio.Sound | null = null;
    try {
      const runtime = await getAudioPlaybackRuntime();
      if (!runtime || request !== generation) return;
      const resolved = await cachedOrBundledAudio(successAudioFilename, source === null ? undefined : () => source);
      if (resolved === null || request !== generation) return;
      created = new runtime.Sound();
      player = created;
      const loaded = await created.loadAsync(resolved, { shouldPlay: false, isLooping: false, positionMillis: 0 });
      if (!loaded.isLoaded || request !== generation) {
        await releasePlayer();
        return;
      }
      const current = created;
      current.setOnPlaybackStatusUpdate(status => {
        if (player !== current) return;
        if ((status.isLoaded && status.didJustFinish) || (!status.isLoaded && status.error)) {
          void enqueue(async () => { if (player === current) await releasePlayer(); });
        }
      });
      const played = await current.playAsync();
      if ((!played.isLoaded || request !== generation) && player === current) await releasePlayer();
    } catch {
      // Loading/playback failures never interrupt either game or show an error.
      if (created && player === created) await releasePlayer();
    }
  });
}
