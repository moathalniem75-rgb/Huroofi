import type { Word } from './letters';
import { getWordIllustration } from './illustrations';

// Match the actual Arabic word, not the old generic icon (camel != horse).
export function wordImage(word: Word) {
  return getWordIllustration(word.text);
}
