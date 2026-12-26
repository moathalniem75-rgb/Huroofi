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

export function playMaddSound(id: number, ending: number, muted: boolean): Promise<void> {
  return playMaddRecording(id, ending, muted);
}

export function playMaddIntroSound(ending: number, muted: boolean): Promise<void> {
  return playMaddRecording(1, ending, muted, true);
}

// Both Madd item types share the existing latest-tap queue and player so
// a new introduction sound cannot overlap an existing syllable recording.
function playMaddRecording(id: number, ending: number, muted: boolean, intro = false): Promise<void> {
  const request = ++generation;
  return enqueue(async () => {
    if (request !== generation) return;
    // Stop first even if the newly tapped syllable has no supplied recording.
    if (!await releasePlayer() || request !== generation || muted) return;
    const load = intro ? maddIntroSoundAssets[ending] : maddAssets[id]?.[ending];
    const filename = intro ? null : maddAudioFilename(id, ending);
    if (intro ? !load : !filename) return; // Keep existing unavailable syllables silent; never substitute sounds.
    let created: Audio.Sound | null = null;
    try {
      const runtime = await getAudioPlaybackRuntime();
      if (!runtime || request !== generation) return;
      // Introduction items use ONLY their own bundled asset: no cache lookup,
      // prefetch, remote URI or streaming, even on their very first tap.
      const source = intro
        ? (load ? load() : null)
        : (filename ? await cachedOrBundledAudio(filename, load) : null);
      if (source === null || request !== generation) return;
      created = new runtime.Sound();
      player = created;
      const status = await created.loadAsync(source, { shouldPlay: false });
      if (!status.isLoaded || request !== generation) {
        await releasePlayer();
        return;
      }
      const current = created;
      current.setOnPlaybackStatusUpdate(update => {
        if (player !== current) return;
        if ((update.isLoaded && update.didJustFinish) || (!update.isLoaded && update.error)) {
          void enqueue(async () => { if (player === current) await releasePlayer(); });
        }
      });
      await current.playAsync();
      if (request !== generation && player === current) await releasePlayer();
    } catch {
      // Missing, unreadable or invalid Madd media never produces a child-facing error.
      if (created && player === created) await releasePlayer();
    }
  });
}
