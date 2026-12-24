const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const vm = require('vm');
const recordingPaths = require('../constants/letterSoundPaths.json');
const { ensureBundledAudio } = require('./restore-bundled-audio');

// assets/audio is user-owned and strictly read-only to this script.
// Do not create placeholders, rewrite registries, or rename a conflicting file.
// The letter recording mapping lives in constants/letterSounds.ts.
function crc32(buffer) { let crc=0xffffffff; for(const byte of buffer){crc^=byte;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0; }
function pngChunk(type,data){const name=Buffer.from(type);const length=Buffer.alloc(4);length.writeUInt32BE(data.length);const crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([length,name,data,crc]);}
function createIcon(root){const dir=path.join(root,'assets/images');fs.mkdirSync(dir,{recursive:true});const file=path.join(dir,'icon.png');if(fs.existsSync(file))return;const size=1024;const pixels=Buffer.alloc(size*(size*4+1));for(let y=0;y<size;y++){const start=y*(size*4+1);pixels[start]=0;for(let x=0;x<size;x++){const bowl=Math.abs(Math.hypot((x-512)*0.85,y-480)-225)<23&&y>475;const sides=((x>225&&x<273)||(x>750&&x<798))&&y>420&&y<515;const dot=Math.hypot(x-512,y-800)<34;const corner=Math.hypot(x-810,y-200)<45;const color=bowl||sides?[31,122,99]:dot||corner?[228,188,73]:[250,246,236];const offset=start+1+x*4;pixels[offset]=color[0];pixels[offset+1]=color[1];pixels[offset+2]=color[2];pixels[offset+3]=255;}}const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=6;fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),pngChunk('IHDR',ihdr),pngChunk('IDAT',zlib.deflateSync(pixels)),pngChunk('IEND',Buffer.alloc(0))]));}
function createWordData(root) {
 const source = fs.readFileSync(path.join(root, 'services/letters.ts'), 'utf8');
 const match = source.match(/const rows = (\[[\s\S]*?\n\]);/);
 if (!match) throw new Error('Letter data not found');
 const rows = vm.runInNewContext(match[1]);
 const data = rows.map((r, i) => ({id: i+1, letter:r[0], name:r[1], words:[0,1,2].map(q => ({text:r[q+2], position:['beginning','middle','end'][i === 16 && q === 2 ? 1 : q], icon:r[q+5], image:`assets/words/word_${String(i+1).padStart(2,'0')}_${q+1}.svg`}))}));
 const dir = path.join(root, 'assets/data');
 fs.mkdirSync(dir, {recursive:true});
 fs.writeFileSync(path.join(dir, 'letters.json'), JSON.stringify(data, null, 2));
 // Same premium flat-vector source/template as the in-app images.
 const artwork = require('../assets/illustrations/artwork.json');
 fs.mkdirSync(path.join(root, 'assets/words'), {recursive:true});
 for (const letter of data) for (const word of letter.words) {
  const key = word.text.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
  const fragment = artwork.words[key];
  if (!fragment) throw new Error(`Missing illustration for ${word.text}`);
  const svg = artwork.template.replace('{{defs}}', artwork.defs).replace('{{art}}', fragment).replace(/ href=/g, ' xlink:href=');
  const file = path.join(root, word.image);
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== svg) fs.writeFileSync(file, svg);
 }
}

// Build-safe static imports must be generated before Metro resolves assets.
// Only the external manifest is written; user audio is inspected read-only.
function prepareLetterSoundAssets(root = path.resolve(__dirname, '..')) {
 const mappingFile = path.join(root, 'constants', 'letterSounds.ts');
 if (!fs.existsSync(mappingFile)) return;
 const mapping = fs.readFileSync(mappingFile, 'utf8');
 const filenames = [...new Set([...mapping.matchAll(/file:\s*'([a-z0-9]+\.mp4)'/g)].map(match => match[1]))];
 const entries = [];
 const missing = [];
 for (const filename of filenames) {
  // Prefer the current GitHub upload, including spelling aliases such as
  // saad/sad, ain/ayn, tha/taa2 and heh/haa2. Older exports may still have
  // assets/audio; only use that path when the file actually exists there.
  const candidates = [...new Set([recordingPaths[filename], `assets/audio/${filename}`].filter(Boolean))];
  let resolved = '';
  for (const candidate of candidates) {
   try {
    const file = path.join(root, candidate);
    if (fs.existsSync(file)) {
     const info = fs.statSync(file);
     if (info.isFile() && info.size > 0) { resolved = candidate; break; }
    }
   } catch (error) {
    console.warn(`[audio] Could not inspect ${candidate}.`, error);
   }
  }
  if (resolved) entries.push(`  '${filename}': () => require('../${resolved}'),`);
  else missing.push(recordingPaths[filename] || `assets/${filename}`);
 }
 const output = '// Generated from verified recording paths by scripts/prepare-assets.js.\n'
  + '// Logical keys stay stable; literal requires match the GitHub uploads in assets/.\n'
  + 'export const letterSoundAssets: Readonly<Record<string, (() => number) | undefined>> = {\n'
  + entries.join('\n') + '\n};\n';
 const manifest = path.join(root, 'constants', 'letterSoundAssets.ts');
 const previous = fs.existsSync(manifest) ? fs.readFileSync(manifest, 'utf8') : '';
 // A config/bootstrap run may temporarily see no uploaded recordings. Never
 // replace an already populated manifest with {}, disabling every sound.
 // An initially empty project still omits unavailable files as before.
 const hasPreviousRecordings = /require\(['"]\.\.\/assets\/[^'"]+['"]\)/.test(previous);
 if (entries.length === 0 && hasPreviousRecordings) {
  console.warn('[audio] No recordings are visible to asset preparation; preserving the existing local require() manifest. If files were deliberately removed, update constants/letterSoundAssets.ts explicitly.');
  return;
 }
 if (previous !== output) {
  fs.writeFileSync(manifest, output);
  if (missing.length) {
   console.warn(`[audio] Missing or empty recordings omitted from the bundle: ${missing.join(', ')}. Restore them and restart Expo or run node scripts/prepare-assets.js; tapping them reports a playback error.`);
  }
 }
}

// Separate, read-only original-recording catalog for Letter Sounds ONLY.
// Do not fall back to the newer assets/ files or touch either recording set.
function prepareOriginalLetterSoundAssets(root = path.resolve(__dirname, '..')) {
 const mappingFile = path.join(root, 'constants', 'letterSounds.ts');
 const mapping = fs.existsSync(mappingFile) ? fs.readFileSync(mappingFile, 'utf8') : '';
 const filenames = [...new Set([...mapping.matchAll(/file:\s*'([a-z0-9]+\.mp4)'/g)].map(match => match[1]))];
 // Restore originals before generating the Letter Sounds-only local catalog.
 // Activity/Race recordings and their mapping remain unchanged.
 ensureBundledAudio(root, filenames);
 const entries = [];
 for (const filename of filenames) {
  const relative = `assets/audio/${filename}`;
  try {
   const info = fs.statSync(path.join(root, relative));
   if (info.isFile() && info.size > 0) {
    entries.push(`  '${filename}': () => require('../${relative}'),`);
   }
  } catch { /* Absent originals must not create unresolved Metro imports. */ }
 }
 const output = '// Generated from existing original recordings by scripts/prepare-assets.js.\n'
  + '// Letter Sounds ONLY: no fallback to the Racing/Exercises assets/ files.\n'
  + 'export const originalLetterSoundAssets: Readonly<Record<string, (() => number) | undefined>> = {\n'
  + entries.join('\n') + '\n};\n';
 const manifest = path.join(root, 'constants', 'originalLetterSoundAssets.ts');
 fs.mkdirSync(path.dirname(manifest), { recursive: true });
 if (!fs.existsSync(manifest) || fs.readFileSync(manifest, 'utf8') !== output) fs.writeFileSync(manifest, output);
}

function prepareAssets(root = path.resolve(__dirname, '..')) {
 createIcon(root);
 createWordData(root);
 prepareLetterSoundAssets(root);
 prepareOriginalLetterSoundAssets(root);
 // assets/audio, its registry, and audio documentation are never changed.
}
module.exports={prepareAssets,prepareLetterSoundAssets,prepareOriginalLetterSoundAssets};
if(require.main===module) prepareAssets();
