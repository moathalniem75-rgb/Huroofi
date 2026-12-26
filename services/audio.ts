import type { Audio } from 'expo-av';
import { getAudioPlaybackRuntime } from './audioRuntime';
import { cachedOrBundledAudio } from './audioCache';
import { letterSounds, getLetterSoundPath } from '@/constants/letterSounds';
import { originalLetterSoundAssets } from '@/constants/originalLetterSoundAssets';
import type { Letter } from '@/services/letters';

// Only Letter Sounds uses the original, read-only assets/audio recordings.
// Its verified manifest omits absent files before Metro resolves require().
// Racing and Exercises retain the newer assets/*.mp4 mapping unchanged.

// Retain the existing intentional development silence for activities whose
// separate name/madd/cheer recordings have not been supplied. Letter Sounds
// never falls back to silence: it always loads the exact uploaded MP4.
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function base64(bytes: number[]): string {
  let out = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const a = bytes[index], b = bytes[index + 1], c = bytes[index + 2];
    const value = (a << 16) | ((b || 0) << 8) | (c || 0);
    out += alphabet[(value >> 18) & 63] + alphabet[(value >> 12) & 63]
      + (b === undefined ? '=' : alphabet[(value >> 6) & 63])
      + (c === undefined ? '=' : alphabet[value & 63]);
  }
  return out;
}
const silentBytes: number[] = [];
for (let index = 0; index < 16; index += 1) {
  silentBytes.push(255, 251, 144, 0, ...Array<number>(413).fill(0));
}
const silentSource = { uri: `data:audio/mpeg;base64,${base64(silentBytes)}` };
const warnedPlaceholders = new Set<string>();

interface ManagedSound {
  player: Audio.Sound;
  file: string;
  disposing: boolean;
}
let activeSound: ManagedSound | null = null;
let generation = 0;
let muted = false;
let operations: Promise<void> = Promise.resolve();

// Serializing unload/load/play also prevents overlapping audio on rapid taps
// while a previous file is still loading. Only the latest request may play.
function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const result = operations.then(operation, operation);
  operations = result.then(() => undefined, () => undefined);
  return result;
}

async function disposeSound(record: ManagedSound): Promise<boolean> {
  if (record.disposing) return true;
  record.disposing = true;
  let stopped = false;
  let unloaded = false;
  try {
    await record.player.stopAsync();
    stopped = true;
  } catch (error) {
    console.warn(`[audio] Could not stop ${record.file}.`, error);
  }
  try {
    await record.player.unloadAsync();
    unloaded = true;
  } catch (error) {
    console.warn(`[audio] Could not unload ${record.file}.`, error);
  }
  if (!stopped && !unloaded) record.disposing = false;
  return stopped || unloaded;
}

async function releaseCurrentSound(): Promise<boolean> {
  const previous = activeSound;
  if (!previous) return true;
  const released = await disposeSound(previous);
  if (released && activeSound === previous) activeSound = null;
  return released;
}

function resolveAudio(file: string): { source: number | { uri: string }; file: string } {
  const recording = letterSounds.find(letter => letter.file === file);
  if (recording) return { source: recording.loadAudio(), file: getLetterSoundPath(recording.file) };

  // The existing home shortcut uses a logical letter_XX key, not a file path.
  // Resolve that key to the same uploaded recording rather than an old MP3.
  const letterKey = /^letter_(\d{2})\.mp3$/.exec(file);
  if (letterKey) {
    const letter = letterSounds.find(item => item.id === Number(letterKey[1]));
    if (!letter) throw new Error(`No recording registered for letter ${letterKey[1]}.`);
    return { source: letter.loadAudio(), file: getLetterSoundPath(letter.file) };
  }

  const placeholder = /^(?:name_(?:0[1-9]|1\d|2[0-8])|madd_(?:0[1-9]|1\d|2[0-8])_[aui]|cheer_(?:success|step))\.mp3$/.test(file);
  if (placeholder) {
    if (!warnedPlaceholders.has(file)) {
      warnedPlaceholders.add(file);
      console.warn(`[audio] ${file}: separate recording not supplied; using existing development silence.`);
    }
    return { source: silentSource, file: `development placeholder: ${file}` };
  }
  throw new Error(`No bundled audio mapping for ${file}.`);
}

export function getLetterSoundLetters(): Letter[] {
  return letterSounds.map(({ id, char, name }) => ({ id, letter: char, name, words: [] }));
}

export async function playLetterSound(id: number): Promise<boolean> {
  const letter = letterSounds.find(item => item.id === id);
  if (!letter) {
    console.error(`[audio] No letter sound registered for id ${id}.`);
    await stopAudio();
    return false;
  }
  const load = originalLetterSoundAssets[letter.file];
  return playManagedAudio(letter.file, {
    load,
    file: `assets/audio/${letter.file}`,
    cacheFile: letter.file,
  });
}

export function setAudioMuted(value: boolean): void {
  const changed = muted !== value;
  muted = value;
  if (value && changed) void stopAudio();
}

export function stopAudio(): Promise<void> {
  generation += 1;
  return enqueue(async () => {
    if (!await releaseCurrentSound()) {
      console.error('[audio] Could not release the active recording.');
    }
  }).catch(() => undefined);
}

export function playAudio(file: string): Promise<boolean> {
  return playManagedAudio(file);
}

// Share the existing player lifecycle without redirecting other callers.
function playManagedAudio(
  file: string,
  recording?: { load?: () => number; file: string; cacheFile: string },
): Promise<boolean> {
  const request = ++generation;
  return enqueue(async () => {
    let createdRecord: ManagedSound | null = null;
    let label = recording?.file ?? getLetterSoundPath(file);
    try {
      if (!await releaseCurrentSound()) {
        throw new Error('Previous sound could not be stopped; refusing overlapping playback.');
      }
      if (request !== generation || muted) return false;
      const runtime = await getAudioPlaybackRuntime();
      if (!runtime || request !== generation || muted) return false;
      const source = recording ? await cachedOrBundledAudio(recording.cacheFile, recording.load) : null;
      if (recording && source === null) return false;
      const resolved = recording
        ? { source: source!, file: recording.file }
        : resolveAudio(file);
      label = resolved.file;
      if (request !== generation || muted) return false;
      const created = await runtime.Sound.createAsync(resolved.source, { shouldPlay: false });
      createdRecord = { player: created.sound, file: label, disposing: false };
      if (request !== generation || muted) {
        await disposeSound(createdRecord);
        return false;
      }
      activeSound = createdRecord;
      const record = createdRecord;
      record.player.setOnPlaybackStatusUpdate(status => {
        if (record.disposing) return;
        if (!status.isLoaded) {
          if (status.error) {
            console.error(`[audio] Playback failed for ${record.file}: ${status.error}`);
            if (activeSound === record) activeSound = null;
            void enqueue(() => disposeSound(record)).catch(() => undefined);
          }
          return;
        }
        if (status.didJustFinish) {
          if (activeSound === record) activeSound = null;
          void enqueue(() => disposeSound(record)).catch(() => undefined);
        }
      });
      const status = await record.player.playAsync();
      if (!status.isLoaded) throw new Error(status.error || 'Recording failed to load.');
      return request === generation && !muted;
    } catch (error) {
      console.error(`[audio] Failed to load or play ${label}.`, error);
      if (createdRecord) {
        const released = await disposeSound(createdRecord);
        if (released && activeSound === createdRecord) activeSound = null;
      }
      return false;
    }
  }).catch(() => false);
}

export function audioName(type: 'letter' | 'name', id: number): string {
  if (type === 'letter') {
    return letterSounds.find(letter => letter.id === id)?.file ?? `letter_${id}.missing`;
  }
  return `name_${String(id).padStart(2, '0')}.mp3`;
}
