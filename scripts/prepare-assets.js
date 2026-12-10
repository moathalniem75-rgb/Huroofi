const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const vm = require('vm');

// GitHub can create a file named assets/audio instead of the audio folder.
// Preserve that file before creating the directory; never discard user content.
function ensureAssetDirectory(directory) {
 if (fs.existsSync(directory)) {
  if (fs.statSync(directory).isDirectory()) return;
  const backupBase = `${directory}.github-original`;
  let backup = backupBase;
  let index = 1;
  while (fs.existsSync(backup)) backup = `${backupBase}.${index++}`;
  fs.renameSync(directory, backup);
 }
 fs.mkdirSync(directory, { recursive: true });
}
function crc32(buffer) { let crc=0xffffffff; for(const byte of buffer){crc^=byte;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0; }
function pngChunk(type,data){const name=Buffer.from(type);const length=Buffer.alloc(4);length.writeUInt32BE(data.length);const crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([length,name,data,crc]);}
function createIcon(root){const dir=path.join(root,'assets/images');fs.mkdirSync(dir,{recursive:true});const file=path.join(dir,'icon.png');if(fs.existsSync(file))return;const size=1024;const pixels=Buffer.alloc(size*(size*4+1));for(let y=0;y<size;y++){const start=y*(size*4+1);pixels[start]=0;for(let x=0;x<size;x++){const bowl=Math.abs(Math.hypot((x-512)*0.85,y-480)-225)<23&&y>475;const sides=((x>225&&x<273)||(x>750&&x<798))&&y>420&&y<515;const dot=Math.hypot(x-512,y-800)<34;const corner=Math.hypot(x-810,y-200)<45;const color=bowl||sides?[31,122,99]:dot||corner?[228,188,73]:[250,246,236];const offset=start+1+x*4;pixels[offset]=color[0];pixels[offset+1]=color[1];pixels[offset+2]=color[2];pixels[offset+3]=255;}}const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=6;fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),pngChunk('IHDR',ihdr),pngChunk('IDAT',zlib.deflateSync(pixels)),pngChunk('IEND',Buffer.alloc(0))]));}
function createWordData(root){const source=fs.readFileSync(path.join(root,'services/letters.ts'),'utf8');const match=source.match(/const rows = (\[[\s\S]*?\n\]);/);if(!match)throw new Error('Letter data not found');const rows=vm.runInNewContext(match[1]);const data=rows.map((r,i)=>({id:i+1,letter:r[0],name:r[1],words:[0,1,2].map(q=>({text:r[q+2],position:['beginning','middle','end'][q],icon:r[q+5],image:`assets/words/word_${String(i+1).padStart(2,'0')}_${q+1}.svg`}))}));const dir=path.join(root,'assets/data');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'letters.json'),JSON.stringify(data,null,2));try{const mdi=require('@mdi/js');const images=path.join(root,'assets/words');fs.mkdirSync(images,{recursive:true});for(const letter of data)for(const word of letter.words){const key='mdi'+word.icon.split('-').map(s=>s[0].toUpperCase()+s.slice(1)).join('');const d=mdi[key]||mdi.mdiImageOutline;const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 220"><rect width="256" height="220" rx="24" fill="#FAF6EC"/><circle cx="128" cy="103" r="79" fill="#DCECE1"/><ellipse cx="128" cy="195" rx="65" ry="7" fill="#F6E6A3"/><g transform="translate(54 28) scale(6.2)"><path d="${d}" fill="#1F7A63"/></g></svg>`;const file=path.join(root,word.image);if(!fs.existsSync(file))fs.writeFileSync(file,svg);}}catch(error){if(error.code!=='MODULE_NOT_FOUND')throw error;}}

function prepareAssets(root = path.resolve(__dirname, '..')) {
 createIcon(root); createWordData(root);
 const dir=path.join(root,'assets/audio'); ensureAssetDirectory(dir);
 const frame=Buffer.alloc(417); frame[0]=0xff; frame[1]=0xfb; frame[2]=0x90; frame[3]=0;
 const silence=Buffer.concat(Array(16).fill(frame));
 const names=[];
 for(let i=1;i<=28;i++) { const id=String(i).padStart(2,'0'); names.push(`letter_${id}.mp3`,`name_${id}.mp3`); for(const suffix of ['a','u','i']) names.push(`madd_${id}_${suffix}.mp3`); }
 names.push('cheer_success.mp3','cheer_step.mp3');
 for(const name of names) { const file=path.join(dir,name); if(!fs.existsSync(file)) fs.writeFileSync(file,silence); }
 fs.writeFileSync(path.join(dir,'registry.ts'),'export const audioAssets: Record<string, number> = {\n'+names.map(n=>`  '${n}': require('./${n}'),`).join('\n')+'\n};\n');
 const table='| File | Location | Description |\n|---|---|---|\n'+names.map(n=>`| ${n} | assets/audio/${n} | ${n.startsWith('letter')?'Letter with fatha':n.startsWith('name')?'Arabic letter name':n.startsWith('madd')?'Madd syllable '+n.slice(-5,-4):n.includes('success')?'Completion cheer':'Step encouragement'} |`).join('\n');
 fs.mkdirSync(path.join(root,'docs'),{recursive:true}); fs.writeFileSync(path.join(root,'docs/AUDIO_FILES.md'),table+'\n');
}
module.exports={prepareAssets,ensureAssetDirectory};
if(require.main===module) prepareAssets();
