// Madd introduction ONLY. These exact files are already synced from GitHub
// into assets/audio; literal local requires bundle them for offline playback.
// Keep this separate from generated syllable catalogs and remote audio caching.
export const maddIntroTexts = ['آ', 'أو', 'إي'] as const;
export const maddIntroSoundAssets: readonly (() => number)[] = [
  () => require('../assets/audio/madd_alef..mp4'),
  () => require('../assets/audio/madd_waw..mp4'),
  () => require('../assets/audio/madd_yaa..mp4'),
];
