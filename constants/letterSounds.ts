// User recordings are read-only. Keep this registry outside assets/audio.
// Lazy, static requires let playback report runtime loading failures by filename.
export interface LetterSound {
  id: number;
  char: string;
  name: string;
  file: string;
  loadAudio: () => number;
}

export const letterSounds: readonly LetterSound[] = [
  { id: 1, char: 'ا', name: 'الألف', file: 'alif.mp4', loadAudio: () => require('../assets/audio/alif.mp4') },
  { id: 2, char: 'ب', name: 'الباء', file: 'baa.mp4', loadAudio: () => require('../assets/audio/baa.mp4') },
  { id: 3, char: 'ت', name: 'التاء', file: 'taa.mp4', loadAudio: () => require('../assets/audio/taa.mp4') },
  { id: 4, char: 'ث', name: 'الثاء', file: 'thaa.mp4', loadAudio: () => require('../assets/audio/thaa.mp4') },
  { id: 5, char: 'ج', name: 'الجيم', file: 'jeem.mp4', loadAudio: () => require('../assets/audio/jeem.mp4') },
  { id: 6, char: 'ح', name: 'الحاء', file: 'haa.mp4', loadAudio: () => require('../assets/audio/haa.mp4') },
  { id: 7, char: 'خ', name: 'الخاء', file: 'khaa.mp4', loadAudio: () => require('../assets/audio/khaa.mp4') },
  { id: 8, char: 'د', name: 'الدال', file: 'dal.mp4', loadAudio: () => require('../assets/audio/dal.mp4') },
  { id: 9, char: 'ذ', name: 'الذال', file: 'thal.mp4', loadAudio: () => require('../assets/audio/thal.mp4') },
  { id: 10, char: 'ر', name: 'الراء', file: 'raa.mp4', loadAudio: () => require('../assets/audio/raa.mp4') },
  { id: 11, char: 'ز', name: 'الزاي', file: 'zay.mp4', loadAudio: () => require('../assets/audio/zay.mp4') },
  { id: 12, char: 'س', name: 'السين', file: 'seen.mp4', loadAudio: () => require('../assets/audio/seen.mp4') },
  { id: 13, char: 'ش', name: 'الشين', file: 'sheen.mp4', loadAudio: () => require('../assets/audio/sheen.mp4') },
  { id: 14, char: 'ص', name: 'الصاد', file: 'sad.mp4', loadAudio: () => require('../assets/audio/sad.mp4') },
  { id: 15, char: 'ض', name: 'الضاد', file: 'dad.mp4', loadAudio: () => require('../assets/audio/dad.mp4') },
  { id: 16, char: 'ط', name: 'الطاء', file: 'taa2.mp4', loadAudio: () => require('../assets/audio/taa2.mp4') },
  { id: 17, char: 'ظ', name: 'الظاء', file: 'zaa.mp4', loadAudio: () => require('../assets/audio/zaa.mp4') },
  { id: 18, char: 'ع', name: 'العين', file: 'ayn.mp4', loadAudio: () => require('../assets/audio/ayn.mp4') },
  { id: 19, char: 'غ', name: 'الغين', file: 'ghayn.mp4', loadAudio: () => require('../assets/audio/ghayn.mp4') },
  { id: 20, char: 'ف', name: 'الفاء', file: 'faa.mp4', loadAudio: () => require('../assets/audio/faa.mp4') },
  { id: 21, char: 'ق', name: 'القاف', file: 'qaf.mp4', loadAudio: () => require('../assets/audio/qaf.mp4') },
  { id: 22, char: 'ك', name: 'الكاف', file: 'kaf.mp4', loadAudio: () => require('../assets/audio/kaf.mp4') },
  { id: 23, char: 'ل', name: 'اللام', file: 'lam.mp4', loadAudio: () => require('../assets/audio/lam.mp4') },
  { id: 24, char: 'م', name: 'الميم', file: 'meem.mp4', loadAudio: () => require('../assets/audio/meem.mp4') },
  { id: 25, char: 'ن', name: 'النون', file: 'noon.mp4', loadAudio: () => require('../assets/audio/noon.mp4') },
  { id: 26, char: 'ه', name: 'الهاء', file: 'haa2.mp4', loadAudio: () => require('../assets/audio/haa2.mp4') },
  { id: 27, char: 'و', name: 'الواو', file: 'waw.mp4', loadAudio: () => require('../assets/audio/waw.mp4') },
  { id: 28, char: 'ي', name: 'الياء', file: 'yaa.mp4', loadAudio: () => require('../assets/audio/yaa.mp4') },
];
