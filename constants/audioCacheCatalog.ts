// Exact originals in the publisher's assets/audio folder; never activity replacements.
export const audioRepositoryBase = 'https://raw.githubusercontent.com/moathalniem75-rgb/Huroofi/main/assets/audio/';
export const letterAudioFiles = [
  'alif.mp4', 'baa.mp4', 'taa.mp4', 'thaa.mp4', 'jeem.mp4', 'haa.mp4', 'khaa.mp4',
  'dal.mp4', 'thal.mp4', 'raa.mp4', 'zay.mp4', 'seen.mp4', 'sheen.mp4', 'sad.mp4',
  'dad.mp4', 'taa2.mp4', 'zaa.mp4', 'ayn.mp4', 'ghayn.mp4', 'faa.mp4', 'qaf.mp4',
  'kaf.mp4', 'lam.mp4', 'meem.mp4', 'noon.mp4', 'haa2.mp4', 'waw.mp4', 'yaa.mp4',
] as const;
// Each row is aa, oo, ee, matching the existing Madd buttons. Alif has no recordings.
const maddPrefixes = ['', 'ba', 'ta', 'tha', 'jim', 'haa', 'kha', 'dal', 'dhal', 'ra', 'zay', 'sin', 'shin', 'sad', 'dad', 'taa', 'zaa', 'ayn', 'ghayn', 'fa', 'qaf', 'kaf', 'lam', 'mim', 'nun', 'ha', 'waw', 'ya'];
export function maddAudioFilename(id: number, ending: number): string | null {
  if (!Number.isInteger(id) || id < 2 || id > 28 || !Number.isInteger(ending) || ending < 0 || ending > 2) return null;
  if (id === 6 && ending === 0) return 'hha_aa..mp4';
  if (id === 17 && ending === 0) return 'zaa_aa.mp4';
  if (id === 26 && ending === 2) return 'ha._ee.mp4';
  return `${maddPrefixes[id - 1]}_${['aa', 'oo', 'ee'][ending]}..mp4`;
}
export const successAudioFilename = 'drawing_success..mp4';
export const audioCacheFiles: readonly string[] = [
  ...letterAudioFiles,
  ...Array.from({ length: 27 }, (_, index) => [0, 1, 2].map(ending => maddAudioFilename(index + 2, ending)!)).flat(),
  successAudioFilename,
];
export const audioCacheOptions = { concurrency: 2, attempts: 3, backoffMs: 600, timeoutMs: 15000, maxFileBytes: 2 * 1024 * 1024 } as const;
export function firstAudioSet(activeId: number): string[] {
  const active = Number.isInteger(activeId) && activeId >= 1 && activeId <= 28 ? activeId : 1;
  const syllables = [0, 1, 2].map(ending => maddAudioFilename(active, ending)).filter((file): file is string => file !== null);
  return [...new Set([letterAudioFiles[active - 1], ...letterAudioFiles.slice(0, 6), ...syllables, successAudioFilename])];
}
