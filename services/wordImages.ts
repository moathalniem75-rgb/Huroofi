import * as mdi from '@mdi/js';
import type { Word } from './letters';
const palette = { base:'#FAF6EC', mint:'#DCECE1', green:'#1F7A63', gold:'#F6E6A3', pink:'#F3DCD3' };
// Bundled SVG pictograms: every word has an independent offline image slot.
export function wordImage(word: Word) {
 const key='mdi'+word.icon.split('-').map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join('');
 const paths=mdi as unknown as Record<string,string>;
 const path=paths[key]||paths.mdiImageOutline;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="220" viewBox="0 0 256 220"><rect width="256" height="220" rx="24" fill="${palette.base}"/><circle cx="128" cy="103" r="79" fill="${palette.mint}"/><ellipse cx="128" cy="195" rx="65" ry="7" fill="${palette.gold}"/><circle cx="42" cy="43" r="10" fill="${palette.pink}"/><circle cx="218" cy="155" r="7" fill="${palette.gold}"/><g transform="translate(54 28) scale(6.2)"><path d="${path}" fill="${palette.green}"/></g></svg>`;
 return {uri:`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`};
}
