import {
  missingLetterWords, missingLetterLookalikes, missingLetterRoundCount,
  type MissingLetterWord,
} from '@/constants/missingLetterWords';
import { getWordIllustration, type IllustrationSource } from '@/services/illustrations';

export interface MissingLetterRound extends MissingLetterWord {
  choices: string[];
  picture: IllustrationSource | null;
  incompleteWord: string;
}

function shuffled<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

// Small bundled drawings for objects without a precise emoji or existing artwork.
const simpleDrawings: Readonly<Record<string, string>> = {
  'ذهب': '<path d="M55 186L85 111H217L245 186Z" fill="#efc548" stroke="#9a711c" stroke-width="8"/><path d="M85 111L109 87H198L217 111Z" fill="#ffe79a" stroke="#9a711c" stroke-width="8"/><path d="M55 186V218H245V186M217 111L198 87" fill="#dca72d" stroke="#9a711c" stroke-width="8"/>',
  'ظل': '<circle cx="242" cy="55" r="24" fill="#f4ce51"/><ellipse cx="182" cy="242" rx="90" ry="19" fill="#b7b8ac"/><path d="M106 146V237" stroke="#8d644b" stroke-width="20"/><circle cx="106" cy="110" r="58" fill="#4d9874"/><circle cx="67" cy="133" r="37" fill="#62ae83"/><circle cx="146" cy="130" r="40" fill="#62ae83"/>',
  'وسادة': '<path d="M54 77Q150 91 246 77Q229 150 246 224Q151 208 54 224Q70 152 54 77Z" fill="#d0e6f2" stroke="#527a91" stroke-width="7"/><path d="M76 99Q150 110 224 99M76 202Q150 191 224 202" fill="none" stroke="#8ab2c8" stroke-width="5"/>',
  'لوز': '<path d="M150 45C205 92 221 156 191 219C168 260 126 255 105 218C76 160 98 99 150 45Z" fill="#be8756" stroke="#84573c" stroke-width="7"/><path d="M151 77Q174 155 150 224M128 108Q108 168 124 207M176 115Q192 170 173 206" fill="none" stroke="#e8bf8e" stroke-width="6" stroke-linecap="round"/>',
  'يقطين': '<path d="M147 84Q141 51 164 42" fill="none" stroke="#577844" stroke-width="16" stroke-linecap="round"/><ellipse cx="96" cy="167" rx="55" ry="77" fill="#e8a03f" stroke="#bb712b" stroke-width="5"/><ellipse cx="204" cy="167" rx="55" ry="77" fill="#e8a03f" stroke="#bb712b" stroke-width="5"/><ellipse cx="150" cy="170" rx="61" ry="82" fill="#f2b34e" stroke="#bb712b" stroke-width="5"/><path d="M150 96Q127 170 150 248" fill="none" stroke="#db9137" stroke-width="5"/>',
  'رمان': '<path d="M123 91L116 60L139 76L150 47L161 76L185 60L176 91" fill="#c9534c" stroke="#963d36" stroke-width="5"/><circle cx="150" cy="168" r="83" fill="#da6c60" stroke="#963d36" stroke-width="6"/><path d="M170 102Q231 124 232 175Q228 223 174 245Z" fill="#fff0d4" stroke="#963d36" stroke-width="5"/><g fill="#b84443"><ellipse cx="194" cy="142" rx="9" ry="12"/><ellipse cx="212" cy="161" rx="8" ry="11"/><ellipse cx="188" cy="176" rx="9" ry="12"/><ellipse cx="209" cy="197" rx="8" ry="11"/><ellipse cx="184" cy="215" rx="8" ry="11"/></g>',
};

function pictureFor(word: string): IllustrationSource | null {
  const drawing = simpleDrawings[word];
  if (drawing) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">${drawing}</svg>`;
    return { uri: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}` };
  }
  try { return getWordIllustration(word); } catch { return null; }
}

export function initialLetterForm(letter: string): string {
  // These letters do not connect to the following letter in Arabic.
  return ['أ', 'ا', 'د', 'ذ', 'ر', 'ز', 'و'].includes(letter) ? letter : `${letter}ـ`;
}

export function createMissingLetterSession(previousLetterIds: readonly number[] = []): MissingLetterRound[] {
  const letterIds = [...new Set(missingLetterWords.map(item => item.letterId))];
  // Every new session uses six distinct letters, none from the previous session.
  const available = letterIds.filter(id => !previousLetterIds.includes(id));
  const selected = shuffled(available.length >= missingLetterRoundCount ? available : letterIds)
    .slice(0, missingLetterRoundCount);
  return selected.map(letterId => {
    const word = shuffled(missingLetterWords.filter(item => item.letterId === letterId))[0];
    return {
      ...word,
      choices: shuffled([word.letter, ...missingLetterLookalikes[word.letter]]),
      picture: pictureFor(word.word),
      incompleteWord: `_${word.word.slice(1)}`,
    };
  });
}
