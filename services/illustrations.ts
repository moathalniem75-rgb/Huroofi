import artwork from '@/assets/illustrations/artwork.json';

export interface IllustrationSource { uri: string }
export type SectionCoverKey = keyof typeof artwork.covers;
const cache = new Map<string, IllustrationSource>();

export function normalizeIllustrationWord(text: string): string {
  return text.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
}

function renderIllustration(key: string, fragment: string): IllustrationSource {
  const existing = cache.get(key);
  if (existing) return existing;
  if (!fragment) throw new Error(`Missing Huroofi illustration: ${key}`);
  // SVG 1.1 xlink references keep the same offline artwork compatible with
  // Android's SVG decoder and web. Every reference stays within this image.
  const svg = artwork.template
    .replace('{{defs}}', artwork.defs)
    .replace('{{art}}', fragment)
    .replace(/ href=/g, ' xlink:href=');
  const source = { uri: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}` };
  cache.set(key, source);
  return source;
}

export function getWordIllustration(text: string): IllustrationSource {
  const key = normalizeIllustrationWord(text);
  const fragments: Record<string, string> = artwork.words;
  return renderIllustration(`word:${key}`, fragments[key]);
}

export function getSectionCover(key: SectionCoverKey): IllustrationSource {
  return renderIllustration(`cover:${key}`, artwork.covers[key]);
}
