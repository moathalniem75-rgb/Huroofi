// Run: node --test scripts/audio-cache.test.js scripts/android-permissions.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
function load(filename) {
 const result = { exports: {} };
 const source = ts.transpileModule(fs.readFileSync(path.join(root, filename), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
 vm.runInNewContext(source, { exports: result.exports, module: result, setTimeout, clearTimeout });
 return result.exports;
}
const { createAudioCache } = load('services/audioCacheEngine.ts');
const catalog = load('constants/audioCacheCatalog.ts');
function atom(name, payload = Buffer.alloc(0)) {
 const header = Buffer.alloc(8); header.writeUInt32BE(8 + payload.length); header.write(name, 4); return Buffer.concat([header, payload]);
}
const recording = Buffer.concat([atom('ftyp', Buffer.from('isom0000')), atom('mdat', Buffer.alloc(32)), atom('moov', Buffer.alloc(16))]);
const md5 = bytes => crypto.createHash('md5').update(bytes).digest('hex');
function fixture({ status = 200, offline = false, corrupt = false, delay = 3, throwConstructor = false, storageError = false } = {}) {
 const files = new Map(), attempts = new Map();
 let running = 0, maximum = 0, moves = 0;
 const fs = {
  documentDirectory: 'file:///private/',
  makeDirectoryAsync: async () => { if (storageError) throw new Error('Disk unavailable'); },
  readDirectoryAsync: async directory => [...files.keys()].filter(uri => uri.startsWith(directory)).map(uri => uri.slice(directory.length)),
  getInfoAsync: async uri => { const bytes = files.get(uri); return bytes ? { exists: true, size: bytes.length, md5: md5(bytes), isDirectory: false } : { exists: false }; },
  readAsStringAsync: async (uri, options) => {
   const bytes = files.get(uri); if (!bytes) throw new Error('Missing file');
   return options?.encoding === 'base64' ? bytes.subarray(options.position, options.position + options.length).toString('base64') : bytes.toString('utf8');
  },
  writeAsStringAsync: async (uri, text) => { files.set(uri, Buffer.from(text)); },
  moveAsync: async ({ from, to }) => { if (!files.has(from)) throw new Error('Missing temp file'); moves++; files.set(to, files.get(from)); files.delete(from); },
  deleteAsync: async uri => { files.delete(uri); },
  createDownloadResumable: (url, uri, options, progress) => {
   if (throwConstructor) throw new Error('Native initialization unavailable');
   const filename = decodeURIComponent(url.split('/').at(-1));
   let paused = false, task = null;
   return {
    downloadAsync: () => {
     task = (async () => {
      attempts.set(filename, (attempts.get(filename) || 0) + 1);
      running++; maximum = Math.max(maximum, running);
      try {
       files.set(uri, recording.subarray(0, 12));
       await new Promise(resolve => setTimeout(resolve, delay));
       if (offline || paused) throw new Error('Network disconnected');
       const bytes = corrupt ? Buffer.from('<html>not an MP4 file</html>') : recording;
       files.set(uri, bytes);
       progress({ totalBytesWritten: bytes.length, totalBytesExpectedToWrite: bytes.length });
       return { status, headers: { 'Content-Length': String(bytes.length) }, md5: md5(bytes) };
      } finally { running--; }
     })();
     return task;
    },
    pauseAsync: async () => { paused = true; try { await task; } catch {} },
   };
  },
 };
 const options = { loadFileSystem: async () => fs, files: catalog.audioCacheFiles, baseUrl: catalog.audioRepositoryBase, concurrency: 2, attempts: 3, backoffMs: 1, timeoutMs: 100, maxFileBytes: 2000000 };
 const cache = createAudioCache(options); cache.resume();
 return { cache, files, attempts, options, get maximum() { return maximum; }, get moves() { return moves; } };
}
test('all 28 original filenames and 81 exact Madd filenames are unique, with no Alif substitutions', () => {
 assert.equal(catalog.letterAudioFiles.length, 28);
 assert.equal(catalog.audioCacheFiles.length, 110);
 assert.equal(new Set(catalog.audioCacheFiles).size, 110);
 assert.equal(catalog.maddAudioFilename(1, 0), null);
 assert.equal(catalog.maddAudioFilename(6, 0), 'hha_aa..mp4');
 assert.equal(catalog.maddAudioFilename(17, 0), 'zaa_aa.mp4');
 assert.equal(catalog.maddAudioFilename(26, 2), 'ha._ee.mp4');
 assert.equal(catalog.firstAudioSet(28)[0], 'yaa.mp4');
 const originals = fs.readFileSync(path.join(root, 'constants/originalLetterSoundAssets.ts'), 'utf8');
 for (const name of catalog.letterAudioFiles) assert.ok(originals.includes(`'${name}'`));
});
test('prefetch never exceeds two downloads, deduplicates taps and skips valid committed cache across launches', async () => {
 const f = fixture();
 await Promise.all([f.cache.prefetch(catalog.letterAudioFiles), f.cache.prefetch(['baa.mp4', 'jeem.mp4'], true)]);
 assert.equal(f.maximum, 2);
 assert.equal(f.attempts.get('baa.mp4'), 1);
 const uri = await f.cache.get('baa.mp4'); assert.ok(uri.startsWith('file:///private/'));
 const calls = [...f.attempts.values()].reduce((a, b) => a + b, 0);
 const restarted = createAudioCache(f.options); restarted.resume();
 assert.equal(await restarted.get('baa.mp4'), uri);
 await restarted.prefetch(catalog.letterAudioFiles);
 assert.equal([...f.attempts.values()].reduce((a, b) => a + b, 0), calls);
 f.cache.pause(); restarted.pause();
});
test('partial, corrupted and uncommitted files are never served', async () => {
 const f = fixture();
 await f.cache.prefetch(['alif.mp4']);
 const uri = await f.cache.get('alif.mp4'); assert.ok(uri);
 const changed = Buffer.from(f.files.get(uri)); changed[30] ^= 1; f.files.set(uri, changed);
 assert.equal(await f.cache.get('alif.mp4'), null);
 f.files.delete(`${uri}.json`);
 assert.equal(await f.cache.get('alif.mp4'), null);
 const bad = fixture({ corrupt: true }); await bad.cache.prefetch(['baa.mp4']);
 assert.equal(await bad.cache.get('baa.mp4'), null); assert.equal(bad.moves, 0);
 assert.equal([...bad.files.keys()].some(uri => uri.endsWith('.part')), false);
});
test('404 is not retried; airplane mode retries only three times and never rejects or commits', async () => {
 const missing = fixture({ status: 404 }); await missing.cache.prefetch(['alif.mp4']);
 assert.equal(missing.attempts.get('alif.mp4'), 1); assert.equal(missing.moves, 0);
 const offline = fixture({ offline: true }); await offline.cache.prefetch(['alif.mp4']);
 assert.equal(offline.attempts.get('alif.mp4'), 3); assert.equal(offline.moves, 0);
 assert.equal(await offline.cache.get('alif.mp4'), null);
 assert.equal(await offline.cache.get('../secret.mp4'), null);
});
test('native constructor failure, storage failure and download timeout resolve safely', async () => {
 for (const settings of [{ throwConstructor: true }, { storageError: true }]) {
  const f = fixture(settings); await f.cache.prefetch(['alif.mp4']); assert.equal(await f.cache.get('alif.mp4'), null);
 }
 const f = fixture({ delay: 20 });
 const timed = createAudioCache({ ...f.options, timeoutMs: 2 }); timed.resume();
 await timed.prefetch(['alif.mp4']); assert.equal(await timed.get('alif.mp4'), null);
 assert.equal(f.moves, 0); timed.pause();
});
test('backgrounding cancels pending/in-flight work without promoting partial files; resume can recover', async () => {
 const f = fixture({ delay: 15 });
 const pending = f.cache.prefetch(catalog.letterAudioFiles);
 await new Promise(resolve => setTimeout(resolve, 2)); f.cache.pause(); await pending;
 assert.equal(f.maximum <= 2, true); assert.equal(f.moves, 0);
 assert.equal([...f.files.keys()].some(uri => uri.endsWith('.part')), false);
 f.cache.resume(); await f.cache.prefetch(['alif.mp4']); assert.ok(await f.cache.get('alif.mp4'));
 f.cache.pause();
});
