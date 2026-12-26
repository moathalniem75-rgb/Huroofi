import { createAudioCache, type CacheFileSystem } from './audioCacheEngine';
import { audioCacheFiles, audioCacheOptions, audioRepositoryBase, firstAudioSet } from '@/constants/audioCacheCatalog';

const cache = createAudioCache({
  ...audioCacheOptions, files: audioCacheFiles, baseUrl: audioRepositoryBase,
  loadFileSystem: async () => {
    try {
      // Existing Expo SDK's legacy-compatible root API, lazily loaded inside try/catch.
      const fs = await import('expo-file-system');
      return fs as unknown as CacheFileSystem;
    } catch { return null; }
  },
});
export const getCachedAudio = cache.get;
export const prefetchAudioFiles = cache.prefetch;
export const pauseAudioPreloading = cache.pause;
export function startAudioPreloading(activeId: number): void {
  try {
    cache.resume();
    const first = firstAudioSet(activeId);
    // Immediate priority phase, then all other originals through the same two-worker queue.
    const remaining = audioCacheFiles.filter(file => !first.includes(file));
    void cache.prefetch(first, true).then(() => cache.prefetch(remaining)).catch(() => undefined);
  } catch { /* Never block launch. */ }
}
export async function cachedOrBundledAudio(file: string, load?: () => number): Promise<number | { uri: string } | null> {
  try {
    const uri = await cache.get(file);
    if (uri) return { uri };
    // No tap waits for a download; existing bundled recordings still work on first offline launch.
    void cache.prefetch([file], true).catch(() => undefined);
    return load ? load() : null;
  } catch { return null; }
}
