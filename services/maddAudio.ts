import type { Audio } from 'expo-av';
import { getAudioPlaybackRuntime } from './audioRuntime';
import { cachedOrBundledAudio } from './audioCache';
import { maddAudioFilename } from '@/constants/audioCacheCatalog';
import { maddSoundAssets } from '@/constants/maddSoundAssets';
import { maddIntroSoundAssets } from '@/constants/maddIntroSoundAssets';

// Madd-only bundled recordings. Preserve the actual uploaded filenames,
// including double dots and the exceptional ح، ط، ظ، ه filenames.
// No original letter recording or shared audio mapping is changed.
// Metro resolves literal requires at build time, even inside try/catch.
// The config generates this catalog using only files actually present locally.
const maddAssets = maddSoundAssets;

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

export function stopMaddSound(): Promise<void> {
  generation += 1;
  return enqueue(async () => { await releasePlayer(); });
}

export type MaddPlaybackErrorHandler = (filename: string, message: string) => void;

// All cards call this same function, queue, Sound instance and load/play sequence.
// Only the six requested cards opt into the bundled introduction map,
// with the exact GitHub recording as fallback when its local loader is unavailable.
// Calls from every other card retain their original source and silent behavior.
export function playMaddSound(
  id: number,
  ending: number,
  muted: boolean,
  intro = false,
  onError?: MaddPlaybackErrorHandler,
): Promise<void> {
  const request = ++generation;
  return enqueue(async () => {
    if (request !== generation) return;
    const filename = intro
      ? ['madd_alef.m4a.mp4', 'madd_waw.m4a.mp4', 'madd_yaa.m4a.mp4'][ending]
      : maddAudioFilename(id, ending);
    let reported = false;
    const reportError = (message: string) => {
      if (!intro || !filename || reported || request !== generation) return;
      reported = true;
      console.error(`[madd] assets/audio/${filename}: ${message}`);
      try { onError?.(filename, message); } catch { /* Error reporting must not interrupt cleanup. */ }
    };
    // Stop first even if the newly tapped syllable has no supplied recording.
    const released = await releasePlayer();
    if (request !== generation || muted) return;
    if (!released) {
      reportError('The previous Madd sound could not be stopped or unloaded.');
      return;
    }
    const load = intro ? maddIntroSoundAssets[ending] : maddAssets[id]?.[ending];
    if (!filename) return;
    let created: Audio.Sound | null = null;
    try {
      const runtime = await getAudioPlaybackRuntime();
      if (request !== generation) return;
      if (!runtime) {
        // The shared runtime suppresses its initialization exception, so do not
        // invent a native error message when it returns null.
        reportError('The shared audio runtime could not initialize. No native error message was returned.');
        return;
      }
      // Prefer the literal local require() for these six cards. A missing loader
      // or unavailable bundled require silently falls back to the exact recording.
      // Remote fallback requires internet; other Madd cards keep their existing source.
      const source = intro
        ? (() => {
            try {
              const bundled = load?.();
              if (bundled != null) return bundled;
            } catch { /* Missing bundled introduction: use the remote source without an alert. */ }
            return {
              uri: 'https://raw.githubusercontent.com/moathalniem75-rgb/Huroofi/main/assets/audio/' + filename,
            };
          })()
        : await cachedOrBundledAudio(filename, load);
      if (request !== generation) return;
      if (source === null) {
        reportError('The bundled audio loader did not return an asset.');
        return;
      }
      created = new runtime.Sound();
      player = created;
      const status = await created.loadAsync(source, { shouldPlay: false });
      if (!status.isLoaded || request !== generation) {
        if (!status.isLoaded) reportError(status.error || 'loadAsync returned isLoaded=false without an error message.');
        await releasePlayer();
        return;
      }
      const current = created;
      current.setOnPlaybackStatusUpdate(update => {
        if (player !== current) return;
        if (!update.isLoaded && update.error) reportError(update.error);
        if ((update.isLoaded && update.didJustFinish) || (!update.isLoaded && update.error)) {
          void enqueue(async () => { if (player === current) await releasePlayer(); });
        }
      });
      const playbackStatus = await current.playAsync();
      if (intro && !playbackStatus.isLoaded) {
        reportError(playbackStatus.error || 'playAsync returned isLoaded=false without an error message.');
        if (player === current) await releasePlayer();
      }
      if (request !== generation && player === current) await releasePlayer();
    } catch (error: unknown) {
      const message = typeof error === 'object' && error !== null && 'message' in error
        ? String(error.message)
        : String(error);
      reportError(message);
      if (created && player === created) await releasePlayer();
    }
  });
}

// Compatibility alias; this is not a different player or playback path.
export function playMaddIntroSound(
  ending: number,
  muted: boolean,
  onError?: MaddPlaybackErrorHandler,
): Promise<void> {
  return playMaddSound(1, ending, muted, true, onError);
}
